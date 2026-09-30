import type { Product } from './schema';

// "scaloneta-05" → "05": el número de modelo dentro de la edición.
export function productModel(id: string): string {
  return id.slice(id.lastIndexOf('-') + 1);
}

// "SCA-05": corto, para que el cliente y el equipo hablen del mismo producto.
export function productCode(product: Pick<Product, 'id' | 'edition'>): string {
  return `${product.edition.slice(0, 3).toUpperCase()}-${productModel(product.id)}`;
}

// Página pública con la foto del producto (el link que va en el WhatsApp).
export function productPath(code: string): string {
  return `/p/${code.toLowerCase()}`;
}
