import type { CardProduct } from '../components/shop/types';
import { cardImage } from './images';
import { productCode, productModel } from './product';
import type { Catalog, Edition, Product } from './schema';
import { resolveOptions } from './stock';

// Datos que necesita la card (isla React) de un producto. Se arma en el build.
export async function toCardProduct(p: Product, edition: Edition, catalog: Catalog, eager: boolean): Promise<CardProduct> {
  const { colors, sizes } = resolveOptions(p, catalog.options);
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
    colors: colors.map((id) => colorById.get(id)!),
    sizes,
    variants: p.variants,
    priceOverride: p.priceOverride,
    price: catalog.pricing[p.garment],
    eager,
  };
}
