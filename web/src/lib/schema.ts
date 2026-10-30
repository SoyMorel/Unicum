import { z } from 'zod';

// Misma forma que va a usar la base de datos del panel.
const slug = z.string().regex(/^[a-z0-9-]+$/, 'solo minúsculas, números y guiones');

export const editionSchema = z.object({
  slug,
  name: z.string().min(1),
  tagline: z.string(),
  description: z.string(),
  order: z.number().int(),
  visible: z.boolean().default(true),
});

export const variantSchema = z.object({
  color: z.string(),
  size: z.string(),
  stock: z.number().int().min(0),
});

export const productSchema = z.object({
  id: slug,
  edition: slug,
  // Opcional: hoy la card muestra la prenda y el número de modelo.
  name: z.string().min(1).optional(),
  garment: slug,
  images: z.array(z.string()).min(1),
  colors: z.array(z.string()).min(1).optional(),
  sizes: z.array(z.string()).min(1).optional(),
  variants: z.array(variantSchema).optional(),
  priceOverride: z.number().int().positive().optional(),
  badges: z.array(z.string()).optional(),
  draft: z.boolean().default(false),
  visible: z.boolean().default(true),
});

export const priceEntrySchema = z.object({
  base: z.number().int().min(0),
  special: z.record(z.string(), z.number().int().min(0)).optional(),
});

export const pricingSchema = z.record(z.string(), priceEntrySchema);

export const optionsSchema = z.object({
  garments: z.array(z.object({
    id: slug,
    label: z.string(),
    plural: z.string(),
    defaultColors: z.array(z.string()).min(1),
    defaultSizes: z.array(z.string()).min(1),
    // Se puede elegir en el armador de "Personalizá".
    customizable: z.boolean().default(false),
  })).min(1),
  colors: z.array(z.object({
    id: slug,
    label: z.string(),
    hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  })).min(1),
  printZones: z.array(z.object({ id: slug, label: z.string() })).min(1),
});

export const siteSchema = z.object({
  brand: z.string(),
  whatsapp: z.string().regex(/^\d{8,15}$/, 'solo números, con código de país'),
  whatsappGreeting: z.string(),
  // Dirección final del sitio (https://…). Vacía mientras no esté publicado: sin ella no hay mapa del sitio.
  url: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).default(''),
  // Google Analytics 4 ("G-…") y el código de verificación de Search Console. Vacíos = apagados.
  analyticsId: z.union([z.literal(''), z.string().regex(/^G-[A-Z0-9]+$/, 'el código de Analytics empieza con G-')]).default(''),
  googleSiteVerification: z.string().default(''),
});

export type Edition = z.output<typeof editionSchema>;
export type Variant = z.output<typeof variantSchema>;
export type Product = z.output<typeof productSchema>;
export type PriceEntry = z.output<typeof priceEntrySchema>;
export type Pricing = z.output<typeof pricingSchema>;
export type Options = z.output<typeof optionsSchema>;
export type ColorOption = Options['colors'][number];
export type GarmentOption = Options['garments'][number];
export type Site = z.output<typeof siteSchema>;

export type Catalog = {
  editions: Edition[];
  products: Product[];
  pricing: Pricing;
  options: Options;
  site: Site;
};
