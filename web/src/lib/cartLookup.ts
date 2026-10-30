import { getCatalog, productsOf, visibleEditions } from './catalog';
import { thumbImage } from './images';
import type { CartLookup, CartProduct } from './order/fromCart';
import { productColors } from './stock';
import { productCode, productModel } from './product';
import { customizableGarments } from './custom';
import { resolveVersions } from './pricing';

// Lo mínimo que el carrito necesita saber de cada producto visible.
export async function buildCartLookup(): Promise<CartLookup> {
  const catalog = getCatalog();
  const garmentLabel = new Map(catalog.options.garments.map((g) => [g.id, g.label]));
  const products: Record<string, CartProduct> = {};
  for (const edition of visibleEditions(catalog)) {
    for (const p of productsOf(catalog, edition.slug)) {
      products[p.id] = {
        code: productCode(p),
        model: productModel(p.id),
        editionName: edition.name,
        garment: p.garment,
        garmentLabel: garmentLabel.get(p.garment) ?? p.garment,
        thumb: await thumbImage(p.images[0]),
        colors: productColors(p, catalog.options),
        versions: resolveVersions(catalog.pricing, catalog.options, p.garment),
        ...(p.variants ? { variants: p.variants } : {}),
      };
    }
  }
  return {
    products,
    colorLabels: Object.fromEntries(catalog.options.colors.map((c) => [c.id, c.label])),
    colorHex: Object.fromEntries(catalog.options.colors.map((c) => [c.id, c.hex])),
    custom: {
      garments: Object.fromEntries(customizableGarments(catalog.options).map((g) => [g.id, {
        label: g.label, colors: g.defaultColors, versions: resolveVersions(catalog.pricing, catalog.options, g.id),
      }])),
      zoneLabels: Object.fromEntries(catalog.options.printZones.map((z) => [z.id, z.label])),
    },
  };
}
