import type { z } from 'zod';
import {
  editionSchema, optionsSchema, pricingSchema, productSchema, siteSchema,
  type Catalog, type Edition, type Product,
} from './schema';
import { productColors } from './stock';
import { resolveVersions, versionSizes } from './pricing';
import { productCode } from './product';

export type RawCatalog = {
  editions: unknown[];
  products: unknown[];
  pricing: unknown;
  options: unknown;
  site: unknown;
};

export function validateCatalog(raw: RawCatalog, imageExists: (path: string) => boolean = () => true): Catalog {
  const issues: string[] = [];

  function parse<S extends z.ZodType>(schema: S, value: unknown, label: string): z.output<S> | undefined {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    const detail = result.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`).join('; ');
    issues.push(`${label}: ${detail}`);
    return undefined;
  }

  const idOf = (value: unknown) =>
    value && typeof value === 'object' && 'id' in value ? ` (${String((value as { id: unknown }).id)})` : '';

  const options = parse(optionsSchema, raw.options, 'options.json');
  const pricing = parse(pricingSchema, raw.pricing, 'pricing.json');
  const site = parse(siteSchema, raw.site, 'site.json');
  const editions = raw.editions
    .map((e, i) => parse(editionSchema, e, `edición #${i}`))
    .filter((e): e is Edition => !!e);
  const products = raw.products
    .map((p, i) => parse(productSchema, p, `producto #${i}${idOf(p)}`))
    .filter((p): p is Product => !!p);

  const seenEditions = new Set<string>();
  for (const e of editions) {
    if (seenEditions.has(e.slug)) issues.push(`edición: slug repetido "${e.slug}"`);
    seenEditions.add(e.slug);
  }

  const seenProducts = new Set<string>();
  const seenCodes = new Set<string>();
  for (const p of products) {
    const where = `producto "${p.id}"`;
    if (seenProducts.has(p.id)) issues.push(`${where}: id repetido "${p.id}"`);
    seenProducts.add(p.id);
    const code = productCode(p);
    if (seenCodes.has(code)) issues.push(`${where}: código repetido "${code}" (cambiá el número del id)`);
    seenCodes.add(code);
    if (!seenEditions.has(p.edition)) issues.push(`${where}: la edición "${p.edition}" no existe`);
    for (const img of p.images) {
      if (!imageExists(img)) issues.push(`${where}: la imagen "${img}" no está en src/assets/products`);
    }
    if (!options) continue;
    if (!options.garments.some((g) => g.id === p.garment)) {
      issues.push(`${where}: la prenda "${p.garment}" no está en options.json`);
      continue;
    }
    if (pricing && !pricing[p.garment]) issues.push(`${where}: la prenda "${p.garment}" está sin precio en pricing.json`);
    const colors = productColors(p, options);
    // Talles posibles del producto: los de todas las versiones de su prenda.
    const sizes = pricing ? resolveVersions(pricing, options, p.garment).flatMap(versionSizes) : [];
    for (const c of colors) {
      if (!options.colors.some((x) => x.id === c)) issues.push(`${where}: el color "${c}" no está en options.json`);
    }
    for (const v of p.variants ?? []) {
      if (!colors.includes(v.color)) issues.push(`${where}: variante con color "${v.color}" que el producto no ofrece`);
      if (!sizes.includes(v.size)) issues.push(`${where}: variante con talle "${v.size}" que el producto no ofrece`);
    }
  }

  // Cada versión de pricing.json usa grupos de talles que tienen que existir en options.json.
  if (options && pricing) {
    for (const [garment, entry] of Object.entries(pricing)) {
      for (const v of entry.versions) {
        for (const set of [v.sizes, v.special?.sizes].filter((s): s is string => !!s)) {
          if (!options.sizeSets[set]) issues.push(`pricing.json: ${garment} / ${v.id} usa el grupo de talles "${set}", que no está en options.json`);
        }
      }
    }
  }

  // Lo mismo para las versiones de options.json (las que usa el armador de Personalizá).
  if (options) {
    for (const [garment, versions] of Object.entries(options.versions)) {
      for (const v of versions) {
        for (const set of [v.sizes, v.specialSizes].filter((s): s is string => !!s)) {
          if (!options.sizeSets[set]) issues.push(`options.json: ${garment} / ${v.id} usa el grupo de talles "${set}", que no está en options.json`);
        }
      }
    }
  }

  if (issues.length || !options || !pricing || !site) {
    throw new Error('Datos del catálogo con errores:\n- ' + issues.join('\n- '));
  }

  return {
    editions: [...editions].sort((a, b) => a.order - b.order),
    products,
    pricing,
    options,
    site,
  };
}
