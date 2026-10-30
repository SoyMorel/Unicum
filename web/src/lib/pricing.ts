import type { Options, Pricing } from './schema';

// Una versión de una prenda, lista para usar: con los talles reales (no el nombre del grupo).
export type PriceVersion = {
  id: string;
  label: string;
  price: number;
  sizes: string[];
  special?: { sizes: string[]; price: number };
};

// Las versiones de una prenda según pricing.json, con sus talles sacados de options.json.
export function resolveVersions(pricing: Pricing, options: Pick<Options, 'sizeSets'>, garment: string): PriceVersion[] {
  return (pricing[garment]?.versions ?? []).map((v) => ({
    id: v.id,
    label: v.label,
    price: v.price,
    sizes: options.sizeSets[v.sizes] ?? [],
    ...(v.special ? { special: { sizes: options.sizeSets[v.special.sizes] ?? [], price: v.special.price } } : {}),
  }));
}

// Todos los talles de una versión: los comunes y después los especiales.
export const versionSizes = (v: PriceVersion): string[] => [...v.sizes, ...(v.special?.sizes ?? [])];

export const isSpecialSize = (v: PriceVersion, size: string): boolean =>
  !v.sizes.includes(size) && (v.special?.sizes.includes(size) ?? false);

// Precio de una unidad: el de la versión, o el de talle especial.
export const versionPrice = (v: PriceVersion, size: string): number =>
  isSpecialSize(v, size) ? v.special!.price : v.price;

// La versión elegida. Sin elegir (carritos guardados antes de las versiones) se usa la primera; una que ya no
// existe no se reemplaza por otra: esa línea se descarta.
export function findVersion(versions: PriceVersion[], id: string | undefined): PriceVersion | undefined {
  return id === undefined ? versions[0] : versions.find((v) => v.id === id);
}

// "Desde $X": la versión más barata de la prenda.
export function startingPrice(versions: PriceVersion[]): number {
  return versions.length ? Math.min(...versions.map((v) => v.price)) : 0;
}

// "$30.000". Un precio en 0 es provisorio y se muestra como "$ —".
export function formatPrice(amount: number): string {
  if (amount <= 0) return '$ —';
  return '$' + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
