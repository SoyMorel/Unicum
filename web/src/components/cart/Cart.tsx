import { useCallback, useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { $cart, $cartOpen, $lastAdded, pruneCart } from '../../lib/cart/store';
import { countItems } from '../../lib/cart/cart';
import { resolveLine, type CartLookup } from '../../lib/order/fromCart';
import CartDrawer from './CartDrawer';
import './Cart.css';

export default function Cart({ lookup }: { lookup: CartLookup }) {
  const lines = useStore($cart);
  const open = useStore($cartOpen);
  const lastAdded = useStore($lastAdded);
  const [bump, setBump] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const close = useCallback(() => $cartOpen.set(false), []);

  // Limpia lo guardado que ya no se puede pedir (producto, color, talle o stock).
  useEffect(() => { pruneCart((line) => resolveLine(line, lookup) !== null); }, [lookup]);

  useEffect(() => {
    if (!lastAdded) return;
    setBump(true);
    setToast(lastAdded.name);
    const t1 = setTimeout(() => setBump(false), 600);
    const t2 = setTimeout(() => setToast(null), 2400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [lastAdded]);

  const count = countItems(lines);

  return (
    <>
      <button
        type="button"
        className={`cart-btn${bump ? ' is-bump' : ''}`}
        aria-label={`Abrir carrito (${count} ${count === 1 ? 'producto' : 'productos'})`}
        aria-expanded={open}
        aria-controls="cart-drawer"
        onClick={() => $cartOpen.set(true)}
        data-cart-button
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="8" cy="21" r="1"></circle>
          <circle cx="19" cy="21" r="1"></circle>
          <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"></path>
        </svg>
        {count > 0 && <span className="cart-btn__count" data-cart-count>{count}</span>}
      </button>
      <div className={`cart-toast${toast ? ' is-visible' : ''}`} role="status" aria-live="polite">
        {toast ? `Agregado: ${toast}` : ''}
      </div>
      <CartDrawer lines={lines} lookup={lookup} open={open} onClose={close} />
    </>
  );
}
