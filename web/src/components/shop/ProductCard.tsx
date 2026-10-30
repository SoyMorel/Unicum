import { useState, type CSSProperties } from 'react';
import { addToCart } from '../../lib/cart/store';
import { MAX_QTY } from '../../lib/cart/cart';
import { formatPrice, versionPrice, versionSizes, type PriceVersion } from '../../lib/pricing';
import { firstAvailable, isAvailable, isColorAvailable } from '../../lib/stock';
import { glowHandlers } from '../../lib/ui/glow';
import type { CardProduct } from './types';
import '../../styles/glow-button.css';
import '../../styles/options.css';
import './ProductCard.css';

export default function ProductCard({ product }: { product: CardProduct }) {
  const colorIds = product.colors.map((c) => c.id);
  const [versionId, setVersionId] = useState(product.versions[0]?.id ?? '');
  const version: PriceVersion | undefined = product.versions.find((v) => v.id === versionId) ?? product.versions[0];
  const sizes = version ? versionSizes(version) : [];
  const initial = firstAvailable(product, colorIds, sizes);
  const soldOut = !version || initial === null;

  const [color, setColor] = useState(initial?.color ?? colorIds[0] ?? '');
  const [size, setSize] = useState(initial?.size ?? sizes[0] ?? '');
  const [qty, setQty] = useState(1);

  const canAdd = !soldOut && sizes.includes(size) && isAvailable(product, color, size);
  const price = version && sizes.includes(size) ? versionPrice(version, size) : 0;
  const title = `${product.garmentLabel} N° ${product.model}`;

  function pickColor(next: string) {
    setColor(next);
    if (!isAvailable(product, next, size)) {
      const fallback = sizes.find((s) => isAvailable(product, next, s));
      if (fallback) setSize(fallback);
    }
  }

  // Al cambiar de versión (por ejemplo, de adulto a niño), el talle pasa a uno que exista en la nueva.
  function pickVersion(id: string) {
    const next = product.versions.find((v) => v.id === id);
    if (!next) return;
    setVersionId(id);
    const nextSizes = versionSizes(next);
    if (!nextSizes.includes(size) || !isAvailable(product, color, size)) {
      setSize(nextSizes.find((s) => isAvailable(product, color, s)) ?? nextSizes[0] ?? '');
    }
  }

  function add() {
    if (!canAdd || !version) return;
    addToCart({ productId: product.id, version: version.id, color, size, qty }, `${title} (${version.label.toLowerCase()})`);
    setQty(1);
  }

  const sizeChips = (list: string[]) => list.map((s) => {
    const ok = isAvailable(product, color, s);
    return (
      <label key={s} className={`chip${ok ? '' : ' is-out'}`}>
        <input type="radio" name={`${product.id}-size`} value={s} checked={size === s} disabled={!ok} onChange={() => setSize(s)} />
        <span>{s}</span>
      </label>
    );
  });

  const { image } = product;

  return (
    <article className={`pcard${soldOut ? ' is-soldout' : ''}`} data-product-id={product.id} data-code={product.code}>
      <div className="pcard__media">
        <img
          src={image.src}
          srcSet={image.srcset}
          sizes={image.sizes}
          width={image.width}
          height={image.height}
          alt={`${product.garmentLabel} ${product.editionName} N° ${product.model}`}
          loading={product.eager ? 'eager' : 'lazy'}
          fetchPriority={product.eager ? 'high' : 'auto'}
          decoding="async"
          draggable={false}
        />
      </div>

      <div className="pcard__panel">
        <div className="pcard__head">
          {/* "N° 05" va siempre junto (espacio que no corta): si no entra, baja entero a la segunda línea. */}
          <h3 className="pcard__name">{`${product.editionName} · N° ${product.model}`}</h3>
          <span className="pcard__price">{formatPrice(price)}</span>
        </div>

        <div className="pcard__body">
          {product.versions.length > 1 && (
            <div className="pcard__group">
              <label className="pcard__label" htmlFor={`${product.id}-version`}>Versión</label>
              <select id={`${product.id}-version`} className="pcard__select" value={version?.id} onChange={(e) => pickVersion(e.target.value)} data-version>
                {product.versions.map((v) => (
                  <option key={v.id} value={v.id}>{`${v.label} · ${formatPrice(v.price)}`}</option>
                ))}
              </select>
            </div>
          )}

          <fieldset className="pcard__group" disabled={soldOut}>
            <legend>Color</legend>
            <div className="pcard__options">
              {product.colors.map((c) => {
                const ok = isColorAvailable(product, c.id, sizes);
                return (
                  <label key={c.id} className={`swatch${ok ? '' : ' is-out'}`} title={c.label}>
                    <input type="radio" name={`${product.id}-color`} value={c.id} checked={color === c.id} disabled={!ok} onChange={() => pickColor(c.id)} />
                    <span className="swatch__dot" style={{ '--swatch': c.hex } as CSSProperties}></span>
                    <span className="sr-only">{c.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="pcard__group" disabled={soldOut}>
            <legend>Talle</legend>
            <div className="pcard__options">{sizeChips(version?.sizes ?? [])}</div>
            {version?.special && (
              <div className="pcard__special">
                <span className="pcard__special-label">Especiales · {formatPrice(version.special.price)}</span>
                <div className="pcard__options">{sizeChips(version.special.sizes)}</div>
              </div>
            )}
          </fieldset>

          <div className="pcard__actions">
            <div className="qty" role="group" aria-label="Cantidad">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Restar uno" disabled={soldOut}>−</button>
              <output aria-live="polite">{qty}</output>
              <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="Sumar uno" disabled={soldOut}>+</button>
            </div>
            <button type="button" className="pcard__add glow-btn" onClick={add} disabled={!canAdd} {...glowHandlers}>
              <span>{soldOut ? 'Sin stock' : 'Agregar al carrito'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
