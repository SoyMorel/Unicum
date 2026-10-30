import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import options from '../data/options.json';
import pricing from '../data/pricing.json';
import site from '../data/site.json';
import type { Catalog, Edition, GarmentOption, Product } from './schema';
import { validateCatalog } from './validate';

const editionFiles = import.meta.glob('/src/content/editions/*.json', { eager: true, import: 'default' });
const productFiles = import.meta.glob('/src/content/products/*.json', { eager: true, import: 'default' });
// Las fotos se buscan directo en la carpeta (sin importarlas): si se importaran acá además de en images.ts,
// Astro copiaría algunos originales pesados al sitio final. Se corre siempre desde la carpeta web (build y pruebas).
const imageExists = (path: string) => existsSync(resolve('src/assets/products', path));

let cached: Catalog | undefined;

// Lee y valida todo. Si algo está mal cargado, el build se frena con la lista de errores.
export function getCatalog(): Catalog {
  cached ??= validateCatalog(
    {
      editions: Object.values(editionFiles),
      products: Object.values(productFiles).flatMap((file) => (Array.isArray(file) ? file : [file])),
      pricing,
      options,
      site,
    },
    imageExists,
  );
  return cached;
}

export function productsOf(catalog: Catalog, editionSlug: string): Product[] {
  return catalog.products.filter((p) => p.visible && p.edition === editionSlug);
}

export function visibleEditions(catalog: Catalog): Edition[] {
  return catalog.editions.filter((e) => e.visible && productsOf(catalog, e.slug).length > 0);
}

export function garmentsInUse(catalog: Catalog): GarmentOption[] {
  const visibleSlugs = new Set(visibleEditions(catalog).map((e) => e.slug));
  const used = new Set(catalog.products.filter((p) => p.visible && visibleSlugs.has(p.edition)).map((p) => p.garment));
  return catalog.options.garments.filter((g) => used.has(g.id));
}

// Una prenda sin precio cargado: sin versiones, o con alguna versión (o su talle especial) en 0.
export function hasMissingPrice(catalog: Catalog, garmentId: string): boolean {
  const versions = catalog.pricing[garmentId]?.versions ?? [];
  return !versions.length || versions.some((v) => v.price <= 0 || (v.special !== undefined && v.special.price <= 0));
}

export function draftSummary(catalog: Catalog): { drafts: number; unpriced: string[] } {
  const inUse = garmentsInUse(catalog);
  return {
    drafts: catalog.products.filter((p) => p.visible && p.draft).length,
    unpriced: inUse.filter((g) => hasMissingPrice(catalog, g.id)).map((g) => g.plural),
  };
}
