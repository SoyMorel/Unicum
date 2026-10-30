import { useEffect, useRef } from 'react';
import { clearCart, removeFromCart, updateQty } from '../../lib/cart/store';
import { isCustomLine, type CartLine } from '../../lib/cart/cart';
import { orderFromCart, resolveCustomLine, resolveLine, type CartLookup, type ResolvedCustom, type ResolvedLine } from '../../lib/order/fromCart';
import { orderChannel } from '../../lib/order';
import { formatPrice } from '../../lib/pricing';
import { track } from '../../lib/analytics';
import GarmentPreview from '../custom/GarmentPreview';
import '../../styles/glow-button.css';

type Props = { lines: CartLine[]; lookup: CartLookup; open: boolean; onClose: () => void };

// "8 (especial)" para los talles especiales de adulto, que tienen otro precio.
const sizeLabel = (size: string, special: boolean) => (special ? `${size} (especial)` : size);

type Row = { kind: 'product'; item: ResolvedLine } | { kind: 'custom'; item: ResolvedCustom };

function QtyControl({ itemKey, qty, title }: { itemKey: string; qty: number; title: string }) {
  return (
    <div className="qty" role="group" aria-label={`Cantidad de ${title}`}>
      <button type="button" onClick={() => updateQty(itemKey, qty - 1)} aria-label="Restar uno">−</button>
      <output>{qty}</output>
      <button type="button" onClick={() => updateQty(itemKey, qty + 1)} aria-label="Sumar uno">+</button>
    </div>
  );
}

export default function CartDrawer({ lines, lookup, open, onClose }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const rows: Row[] = lines.flatMap((l): Row[] => {
    if (isCustomLine(l)) {
      const item = resolveCustomLine(l, lookup);
      return item ? [{ kind: 'custom', item }] : [];
    }
    const item = resolveLine(l, lookup);
    return item ? [{ kind: 'product', item }] : [];
  });
  const products = rows.flatMap((r) => (r.kind === 'product' ? [r.item] : []));
  const hasCustom = rows.some((r) => r.kind === 'custom');
  const missingPrice = products.some((i) => i.unitPrice <= 0);
  const total = products.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
  const onShop = typeof window !== 'undefined' && window.location.pathname === '/';

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('cart-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('cart-open');
      previous?.focus();
    };
  }, [open, onClose]);

  function send() {
    if (!rows.length) return;
    // Para Analytics, cada pedido enviado por WhatsApp es un "contacto" (lead), con lo que se sabe del total.
    track('generate_lead', { method: 'whatsapp', currency: 'ARS', value: total, items: rows.length, custom: hasCustom });
    void orderChannel.send(orderFromCart(lines, lookup));
  }

  return (
    <div className={`cart-layer${open ? ' is-open' : ''}`} inert={!open}>
      <div className="cart-backdrop" onClick={onClose}></div>
      <aside id="cart-drawer" data-lenis-prevent className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabIndex={-1} ref={panelRef}>
        <header className="cart-drawer__head">
          <h2 id="cart-title">Tu carrito</h2>
          <button type="button" className="cart-drawer__close" onClick={onClose} aria-label="Cerrar carrito">×</button>
        </header>

        {rows.length === 0 ? (
          <div className="cart-empty">
            <p>Todavía no agregaste nada. Elegí tu prenda en el Shop o armá tu diseño.</p>
            {/* Fuera del Shop, un atajo para ir a elegir (en el Shop no hace falta: ya estás ahí). */}
            {!onShop && <a className="glow-btn cart-empty__shop" href="/"><span>Ir al Shop</span></a>}
          </div>
        ) : (
          <ul className="cart-lines">
            {rows.map((row) => {
              if (row.kind === 'product') {
                const { item } = row;
                const title = `${item.garment} N° ${item.model}`;
                return (
                  <li key={item.key} className="cart-line" data-cart-line>
                    <img src={item.thumb} alt="" width={60} height={75} loading="lazy" />
                    <div className="cart-line__info">
                      <p className="cart-line__name">{title}</p>
                      <p className="cart-line__meta">{`${item.version} · ${item.edition} · ${item.color} · Talle ${sizeLabel(item.size, item.special)}`}</p>
                      <div className="cart-line__row">
                        <QtyControl itemKey={item.key} qty={item.qty} title={title} />
                        <span className="cart-line__price">{formatPrice(item.unitPrice * item.qty)}</span>
                      </div>
                    </div>
                    <button type="button" className="cart-line__remove" onClick={() => removeFromCart(item.key)} aria-label={`Quitar ${title}`}>×</button>
                  </li>
                );
              }
              const { item } = row;
              const title = `Diseño personalizado · ${item.garment}`;
              const onlyBack = item.line.zones.every((z) => z === 'espalda');
              return (
                <li key={item.key} className="cart-line cart-line--custom" data-cart-line>
                  <div className="cart-line__thumb">
                    <GarmentPreview
                      garment={item.line.garment}
                      garmentLabel={item.garment}
                      color={{ hex: lookup.colorHex[item.line.color] ?? '#0b0b0b', label: item.color }}
                      zones={item.line.zones}
                      zoneLabels={lookup.custom.zoneLabels}
                      view={onlyBack ? 'back' : 'front'}
                    />
                  </div>
                  <div className="cart-line__info">
                    <p className="cart-line__name">{title}</p>
                    <p className="cart-line__meta">{`${item.version} · ${item.color} · Talle ${sizeLabel(item.size, item.special)} · Estampa: ${item.zones.join(' + ').toLowerCase()}`}</p>
                    {item.notes && <p className="cart-line__notes">{`“${item.notes}”`}</p>}
                    <div className="cart-line__row">
                      <QtyControl itemKey={item.key} qty={item.qty} title={title} />
                      <span className="cart-line__price cart-line__price--quote">{item.startingPrice > 0 ? `Desde ${formatPrice(item.startingPrice)}` : 'A cotizar'}</span>
                    </div>
                  </div>
                  <button type="button" className="cart-line__remove" onClick={() => removeFromCart(item.key)} aria-label={`Quitar ${title}`}>×</button>
                </li>
              );
            })}
          </ul>
        )}

        <footer className="cart-foot">
          <div className="cart-total">
            <span>Total estimado</span>
            <strong>{missingPrice || !products.length ? '$ —' : formatPrice(total)}</strong>
          </div>
          {hasCustom && <p className="cart-note">Los diseños personalizados se cotizan aparte por WhatsApp.</p>}
          <button type="button" className="cart-send" onClick={send} disabled={!rows.length} data-cart-send>Consultar por WhatsApp</button>
          {rows.length > 0 && <button type="button" className="cart-clear" onClick={clearCart}>Vaciar carrito</button>}
          <p className="cart-note">Acá no se cobra nada: te respondemos por WhatsApp con disponibilidad y formas de pago.</p>
        </footer>
      </aside>
    </div>
  );
}
