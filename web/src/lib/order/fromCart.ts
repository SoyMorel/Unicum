import { lineKey, type CartLine } from '../cart/cart';
import { unitPrice } from '../pricing';
import type { Pricing } from '../schema';
import type { CatalogOrder, OrderItem } from './types';

export type CartProduct = {
  name: string;
  editionName: string;
  garment: string;
  garmentLabel: string;
  thumb: string;
  priceOverride?: number;
};

export type CartLookup = {
  products: Record<string, CartProduct>;
  pricing: Pricing;
  colorLabels: Record<string, string>;
};

export type ResolvedLine = OrderItem & { key: string; thumb: string };

// Los precios siempre salen de los datos actuales, nunca de lo guardado.
export function resolveLine(line: CartLine, lookup: CartLookup): ResolvedLine | null {
  const product = lookup.products[line.productId];
  if (!product) return null;
  return {
    key: lineKey(line),
    thumb: product.thumb,
    productId: line.productId,
    name: product.name,
    edition: product.editionName,
    garment: product.garmentLabel,
    color: lookup.colorLabels[line.color] ?? line.color,
    size: line.size,
    qty: line.qty,
    unitPrice: unitPrice(lookup.pricing[product.garment], line.size, product.priceOverride),
  };
}

export function orderFromCart(lines: CartLine[], lookup: CartLookup, now: Date = new Date()): CatalogOrder {
  const items: OrderItem[] = lines
    .map((l) => resolveLine(l, lookup))
    .filter((l): l is ResolvedLine => l !== null)
    .map(({ key: _key, thumb: _thumb, ...item }) => item);
  return {
    kind: 'catalog',
    createdAt: now.toISOString(),
    items,
    total: items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0),
  };
}
