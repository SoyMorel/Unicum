import { atom } from 'nanostores';
import { persistentAtom } from '@nanostores/persistent';
import { addLine, decodeCart, pruneLines, removeLine, setQty, type CartLine } from './cart';

// Se guarda en localStorage y se sincroniza entre pestañas.
export const $cart = persistentAtom<CartLine[]>('unicum:cart', [], {
  encode: JSON.stringify,
  decode: decodeCart,
});

export const $cartOpen = atom(false);
export const $lastAdded = atom<{ name: string; at: number } | null>(null);

export function addToCart(line: CartLine, name: string): void {
  $cart.set(addLine($cart.get(), line));
  $lastAdded.set({ name, at: Date.now() });
}

export function updateQty(key: string, qty: number): void {
  $cart.set(setQty($cart.get(), key, qty));
}

export function removeFromCart(key: string): void {
  $cart.set(removeLine($cart.get(), key));
}

export function clearCart(): void {
  $cart.set([]);
}

export function pruneCart(keep: (line: CartLine) => boolean): void {
  const current = $cart.get();
  const pruned = pruneLines(current, keep);
  if (pruned.length !== current.length) $cart.set(pruned);
}
