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
  variants: z.array(variantSchema).optional(),
  badges: z.array(z.string()).optional(),
  draft: z.boolean().default(false),
  visible: z.boolean().default(true),
});

// Cada prenda se vende en una o más versiones (línea clásica, premium, niño…), cada una con su precio y su grupo de
// talles (el nombre de un grupo de "sizeSets" en options.json). special: talles especiales con otro precio.
export const priceVersionSchema = z.object({
  id: slug,
  label: z.string().min(1),
  price: z.number().int().min(0),
  sizes: z.string().min(1),
  special: z.object({ sizes: z.string().min(1), price: z.number().int().min(0) }).optional(),
});

export const garmentPricingSchema = z.object({ versions: z.array(priceVersionSchema).min(1) });

export const pricingSchema = z.record(z.string(), garmentPricingSchema);

export const optionsSchema = z.object({
  garments: z.array(z.object({
    id: slug,
    label: z.string(),
    plural: z.string(),
    defaultColors: z.array(z.string()).min(1),
    // Se puede elegir en el armador de "Personalizá".
    customizable: z.boolean().default(false),
  })).min(1),
  // Versiones de cada prenda (línea clásica, premium, niño…), sin precio: el precio se habla por WhatsApp.
  // sizes / specialSizes: el nombre de un grupo de "sizeSets".
  versions: z.record(z.string(), z.array(z.object({
    id: slug,
    label: z.string().min(1),
    sizes: z.string().min(1),
    specialSizes: z.string().min(1).optional(),
  })).min(1)),
  // Grupos de talles que usan las versiones (adulto, especial, niño…).
  sizeSets: z.record(z.string(), z.array(z.string()).min(1)),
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
export type GarmentPricing = z.output<typeof garmentPricingSchema>;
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
