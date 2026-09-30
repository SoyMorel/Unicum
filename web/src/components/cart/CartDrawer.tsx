import { useEffect, useRef } from 'react';
import { clearCart, removeFromCart, updateQty } from '../../lib/cart/store';
import type { CartLine } from '../../lib/cart/cart';
import { orderFromCart, resolveLine, type CartLookup, type ResolvedLine } from '../../lib/order/fromCart';
import { orderChannel } from '../../lib/order';
import { formatPrice } from '../../lib/pricing';

type Props = { lines: CartLine[]; lookup: CartLookup; open: boolean; onClose: () => void };

export default function CartDrawer({ lines, lookup, open, onClose }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const items = lines.map((l) => resolveLine(l, lookup)).filter((l): l is ResolvedLine => l !== null);
  const missingPrice = items.some((i) => i.unitPrice <= 0);
  const total = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);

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
    if (!items.length) return;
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

        {items.length === 0 ? (
          <p className="cart-empty">Todavía no agregaste nada. Elegí tu prenda en el Shop.</p>
        ) : (
          <ul className="cart-lines">
            {items.map((item) => {
              const title = `${item.garment} N° ${item.model}`;
              return (
              <li key={item.key} className="cart-line" data-cart-line>
                <img src={item.thumb} alt="" width={60} height={75} loading="lazy" />
                <div className="cart-line__info">
                  <p className="cart-line__name">{title}</p>
                  <p className="cart-line__meta">{`${item.edition} · ${item.color} · Talle ${item.size}`}</p>
                  <div className="cart-line__row">
                    <div className="qty" role="group" aria-label={`Cantidad de ${title}`}>
                      <button type="button" onClick={() => updateQty(item.key, item.qty - 1)} aria-label="Restar uno">−</button>
                      <output>{item.qty}</output>
                      <button type="button" onClick={() => updateQty(item.key, item.qty + 1)} aria-label="Sumar uno">+</button>
                    </div>
                    <span className="cart-line__price">{formatPrice(item.unitPrice * item.qty)}</span>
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
            <strong>{missingPrice ? '$ —' : formatPrice(total)}</strong>
          </div>
          <button type="button" className="cart-send" onClick={send} disabled={!items.length} data-cart-send>Consultar por WhatsApp</button>
          {items.length > 0 && <button type="button" className="cart-clear" onClick={clearCart}>Vaciar carrito</button>}
          <p className="cart-note">Acá no se cobra nada: te respondemos por WhatsApp con disponibilidad y formas de pago.</p>
        </footer>
      </aside>
    </div>
  );
}
