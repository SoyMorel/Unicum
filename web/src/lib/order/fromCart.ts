import { isCustomLine, lineKey, type CartLine, type CatalogLine, type CustomLine } from '../cart/cart';
import { unitPrice } from '../pricing';
import type { Pricing, Variant } from '../schema';
import { isAvailable } from '../stock';
import type { CustomItem, Order, OrderItem } from './types';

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

export type CustomGarment = { label: string; colors: string[]; sizes: string[]; price: number };

export type CartLookup = {
  products: Record<string, CartProduct>;
  pricing: Pricing;
  colorLabels: Record<string, string>;
  colorHex: Record<string, string>;
  custom: { garments: Record<string, CustomGarment>; zoneLabels: Record<string, string> };
};

export type ResolvedLine = OrderItem & { key: string; thumb: string };
export type ResolvedCustom = CustomItem & { key: string; line: CustomLine };

// Precios y disponibilidad salen siempre de los datos actuales, nunca de lo guardado:
// una línea cuyo producto, color, talle o stock ya no existe se descarta.
export function resolveLine(line: CatalogLine, lookup: CartLookup): ResolvedLine | null {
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

// Lo mismo para un diseño: se descarta si la prenda dejó de personalizarse o cambió color, talle o zona.
export function resolveCustomLine(line: CustomLine, lookup: CartLookup): ResolvedCustom | null {
  const garment = lookup.custom.garments[line.garment];
  if (!garment || !garment.colors.includes(line.color) || !garment.sizes.includes(line.size)) return null;
  const zones = line.zones.map((z) => lookup.custom.zoneLabels[z]);
  if (!zones.length || zones.some((z) => !z)) return null;
  return {
    key: lineKey(line),
    line,
    garment: garment.label,
    color: lookup.colorLabels[line.color] ?? line.color,
    size: line.size,
    zones,
    ...(line.notes ? { notes: line.notes } : {}),
    qty: line.qty,
    startingPrice: garment.price,
  };
}

export function isAvailableLine(line: CartLine, lookup: CartLookup): boolean {
  return isCustomLine(line) ? resolveCustomLine(line, lookup) !== null : resolveLine(line, lookup) !== null;
}

export function orderFromCart(lines: CartLine[], lookup: CartLookup, now: Date = new Date()): Order {
  const items: OrderItem[] = [];
  const custom: CustomItem[] = [];
  for (const l of lines) {
    if (isCustomLine(l)) {
      const c = resolveCustomLine(l, lookup);
      if (c) {
        const { key: _key, line: _line, ...item } = c;
        custom.push(item);
      }
    } else {
      const r = resolveLine(l, lookup);
      if (r) {
        const { key: _key, thumb: _thumb, ...item } = r;
        items.push(item);
      }
    }
  }
  return {
    kind: 'cart',
    createdAt: now.toISOString(),
    items,
    custom,
    total: items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0),
  };
}
