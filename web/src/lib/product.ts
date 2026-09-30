import type { Product } from './schema';

// "scaloneta-05" → "05": el número de modelo dentro de la edición.
export function productModel(id: string): string {
  return id.slice(id.lastIndexOf('-') + 1);
}

// "SCA-05": código interno (no se le muestra al cliente); queda en el pedido para el panel futuro.
export function productCode(product: Pick<Product, 'id' | 'edition'>): string {
  return `${product.edition.slice(0, 3).toUpperCase()}-${productModel(product.id)}`;
}

// Página pública con la foto del producto (el link que va en el WhatsApp).
export function productPath(id: string): string {
  return `/p/${id}`;
}
