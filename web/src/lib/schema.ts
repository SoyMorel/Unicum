import { z } from 'zod';

// Identificador de archivo o de opción: "remeras", "buzo-canguro".
export const slug = z.string().regex(/^[a-z0-9-]+$/, 'solo minúsculas, números y guiones');

export const optionsSchema = z.object({
  garments: z.array(z.object({
    id: slug,
    label: z.string(),
    plural: z.string(),
    defaultColors: z.array(z.string()).min(1),
    // Se puede elegir en el armador de "Personalizá".
    customizable: z.boolean().default(false),
    // Zonas de estampa que tiene esta prenda (ids de "printZones"). Sin esto, todas.
    zones: z.array(slug).optional(),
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
  // Usuario de Instagram, sin @ (ej. "unicum.ar"). Vacío = el footer no muestra Instagram.
  instagram: z.union([z.literal(''), z.string().regex(/^[A-Za-z0-9._]{1,30}$/, 'solo el usuario, sin @ ni link')]).default(''),
});

export type Options = z.output<typeof optionsSchema>;
export type GarmentOption = Options['garments'][number];
export type Site = z.output<typeof siteSchema>;

export type Catalog = {
  options: Options;
  site: Site;
};
