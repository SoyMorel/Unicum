import { lineKey, type CartLine } from '../cart/cart';
import { unitPrice } from '../pricing';
import type { Pricing, Variant } from '../schema';
import { isAvailable } from '../stock';
import type { CatalogOrder, OrderItem } from './types';

export type CartProduct = {
  code: string;
  model: string;
  editionName: string;
  garment: string;
  garmentLabel: string;
  thumb: string;
  colors: string[];
  sizes: string[];
  variants?: Variant[];
  priceOverride?: number;
};

export type CartLookup = {
  products: Record<string, CartProduct>;
  pricing: Pricing;
  colorLabels: Record<string, string>;
};

export type ResolvedLine = OrderItem & { key: string; thumb: string };

// Precios y disponibilidad salen siempre de los datos actuales, nunca de lo guardado:
// una línea cuyo producto, color, talle o stock ya no existe se descarta.
export function resolveLine(line: CartLine, lookup: CartLookup): ResolvedLine | null {
  const product = lookup.products[line.productId];
  if (!product) return null;
  if (!product.colors.includes(line.color) || !product.sizes.includes(line.size)) return null;
  if (!isAvailable(product, line.color, line.size)) return null;
  return {
    key: lineKey(line),
    thumb: product.thumb,
    productId: line.productId,
    code: product.code,
    model: product.model,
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
