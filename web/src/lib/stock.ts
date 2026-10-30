import type { Options, Product } from './schema';

type StockInfo = Pick<Product, 'variants'>;

// Colores en que se ofrece el producto: los propios o los de su prenda. (Los talles salen de la versión elegida.)
export function productColors(product: Pick<Product, 'garment'> & Partial<Pick<Product, 'colors'>>, options: Options): string[] {
  return product.colors ?? options.garments.find((g) => g.id === product.garment)?.defaultColors ?? [];
}

// Sin variantes cargadas = todo disponible.
export function isAvailable(product: StockInfo, color: string, size: string): boolean {
  if (!product.variants) return true;
  const variant = product.variants.find((v) => v.color === color && v.size === size);
  return !!variant && variant.stock > 0;
}

export function isColorAvailable(product: StockInfo, color: string, sizes: string[]): boolean {
  return sizes.some((size) => isAvailable(product, color, size));
}

export function firstAvailable(
  product: StockInfo,
  colors: string[],
  sizes: string[],
): { color: string; size: string } | null {
  for (const color of colors) {
    for (const size of sizes) {
      if (isAvailable(product, color, size)) return { color, size };
    }
  }
  return null;
}
