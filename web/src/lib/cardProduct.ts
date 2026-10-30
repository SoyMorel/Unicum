import type { CardProduct } from '../components/shop/types';
import { cardImage } from './images';
import { resolveVersions } from './pricing';
import { productCode, productModel } from './product';
import type { Catalog, Edition, Product } from './schema';
import { productColors } from './stock';

// Datos que necesita la card (isla React) de un producto. Se arma en el build.
export async function toCardProduct(p: Product, edition: Edition, catalog: Catalog, eager: boolean): Promise<CardProduct> {
  const colorById = new Map(catalog.options.colors.map((c) => [c.id, c]));
  const garment = catalog.options.garments.find((g) => g.id === p.garment)!;
  return {
    id: p.id,
    code: productCode(p),
    model: productModel(p.id),
    editionName: edition.name,
    garment: p.garment,
    garmentLabel: garment.label,
    image: await cardImage(p.images[0]),
    colors: productColors(p, catalog.options).map((id) => colorById.get(id)!),
    versions: resolveVersions(catalog.pricing, catalog.options, p.garment),
    variants: p.variants,
    eager,
  };
}
