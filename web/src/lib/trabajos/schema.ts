import { z } from 'zod';

const slug = z.string().regex(/^[a-z0-9-]+$/, 'solo minúsculas, números y guiones');
const text = z.string().min(1);

// Una foto (ruta dentro de src/assets/trabajos/, Astro la optimiza) o un video (ruta dentro de public/media/, ya
// comprimido) con su póster (foto de src/assets/trabajos/ que se ve mientras carga o con "reducir movimiento").
const imageSchema = z.object({ type: z.literal('image'), src: text, alt: text });
export const mediaSchema = z.discriminatedUnion('type', [
  imageSchema,
  z.object({ type: z.literal('video'), src: text, poster: text, alt: text }),
]);

// Un rubro de "Qué hacemos" (remeras, gorras, empresas…). mensaje: texto propio para el WhatsApp (opcional).
export const rubroSchema = z.object({
  slug,
  nombre: text,
  texto: text,
  media: mediaSchema,
  orden: z.number().int(),
  mensaje: text.optional(),
});

// Un trabajo destacado: uno por pantalla. cliente: para quién se hizo (opcional).
export const destacadoSchema = z.object({
  slug,
  nombre: text,
  cliente: text.optional(),
  queHicimos: text,
  media: z.array(mediaSchema).min(1).max(2, 'hasta 2 fotos o videos (se muestran dos, superpuestas)'),
  orden: z.number().int(),
});

// La galería es de fotos: un video acá no tendría dónde verse, así que frena el build en vez de desaparecer.
export const galeriaSchema = z.array(imageSchema);

const block = z.object({ kicker: text, title: text, lead: text.optional() });

// Textos fijos de la página (src/data/pages/trabajos.json).
export const trabajosPageSchema = z.object({
  apertura: z.object({ kicker: text, title: text, lead: text, after: text }),
  proceso: block.extend({ pasos: z.array(z.object({ title: text, text })).length(3) }),
  rubros: block,
  destacados: block,
  galeria: block,
  // Final de la página Destacados (distinto del de Trabajos): un "próximo destacado" que es el de quien lee.
  destacadosCierre: z.object({ kicker: text, title: text, para: text, text, cta: text, mensaje: text }),
  cierre: block.extend({
    persona: z.object({ title: text, text, cta: text }),
    empresa: z.object({ title: text, text, cta: text }),
  }),
});

export type Media = z.output<typeof mediaSchema>;
export type Rubro = z.output<typeof rubroSchema>;
export type Destacado = z.output<typeof destacadoSchema>;
export type GaleriaItem = Media;
export type TrabajosPage = z.output<typeof trabajosPageSchema>;
export type Trabajos = { page: TrabajosPage; rubros: Rubro[]; destacados: Destacado[]; galeria: GaleriaItem[] };
