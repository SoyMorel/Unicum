import type { PriceEntry } from './schema';

// Precio de una unidad: propio del producto → especial del talle → base de la prenda.
export function unitPrice(entry: PriceEntry | undefined, size: string, override?: number): number {
  if (override !== undefined) return override;
  if (!entry) return 0;
  return entry.special?.[size] ?? entry.base;
}

// "$30.000". Un precio en 0 es provisorio y se muestra como "$ —".
export function formatPrice(amount: number): string {
  if (amount <= 0) return '$ —';
  return '$' + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
