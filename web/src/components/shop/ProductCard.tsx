import { useState, type CSSProperties } from 'react';
import { addToCart } from '../../lib/cart/store';
import { MAX_QTY } from '../../lib/cart/cart';
import { formatPrice, unitPrice } from '../../lib/pricing';
import { firstAvailable, isAvailable, isColorAvailable } from '../../lib/stock';
import { glowHandlers } from '../../lib/ui/glow';
import type { CardProduct } from './types';
import '../../styles/glow-button.css';
import '../../styles/options.css';
import './ProductCard.css';

export default function ProductCard({ product }: { product: CardProduct }) {
  const colorIds = product.colors.map((c) => c.id);
  const initial = firstAvailable(product, colorIds, product.sizes);
  const soldOut = initial === null;

  const [color, setColor] = useState(initial?.color ?? colorIds[0] ?? '');
  const [size, setSize] = useState(initial?.size ?? product.sizes[0] ?? '');
  const [qty, setQty] = useState(1);

  const canAdd = !soldOut && isAvailable(product, color, size);
  const price = unitPrice(product.price, size, product.priceOverride);
  const title = `${product.garmentLabel} N° ${product.model}`;

  function pickColor(next: string) {
    setColor(next);
    if (!isAvailable(product, next, size)) {
      const fallback = product.sizes.find((s) => isAvailable(product, next, s));
      if (fallback) setSize(fallback);
    }
  }

  function add() {
    if (!canAdd) return;
    addToCart({ productId: product.id, color, size, qty }, title);
    setQty(1);
  }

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
          <h3 className="pcard__name">{`${product.editionName} · N° ${product.model}`}</h3>
          <span className="pcard__price">{formatPrice(price)}</span>
        </div>

        <div className="pcard__body">
          <fieldset className="pcard__group" disabled={soldOut}>
            <legend>Color</legend>
            <div className="pcard__options">
              {product.colors.map((c) => {
                const ok = isColorAvailable(product, c.id, product.sizes);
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
            <div className="pcard__options">
              {product.sizes.map((s) => {
                const ok = isAvailable(product, color, s);
                return (
                  <label key={s} className={`chip${ok ? '' : ' is-out'}`}>
                    <input type="radio" name={`${product.id}-size`} value={s} checked={size === s} disabled={!ok} onChange={() => setSize(s)} />
                    <span>{s}</span>
                  </label>
                );
              })}
            </div>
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
