import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { z } from 'zod';
import pageData from '../../data/pages/trabajos.json';
import galeriaData from '../../content/trabajos/galeria.json';
import {
  destacadoSchema, galeriaSchema, rubroSchema, trabajosPageSchema,
  type Destacado, type Media, type Rubro, type Trabajos,
} from './schema';

type RawFile = { file: string; data: unknown };
export type RawTrabajos = { page: unknown; rubros: RawFile[]; destacados: RawFile[]; galeria: unknown };

const byOrder = <T extends { orden: number }>(a: T, b: T) => a.orden - b.orden;
const fotosDe = (m: Media) => (m.type === 'image' ? [m.src] : [m.poster]);

// Valida todo junto. Si algo está mal cargado, el build se frena con la lista completa de errores.
// imageExists: si la foto existe dentro de src/assets/trabajos/. videoExists: si el video existe dentro de public/media/.
export function parseTrabajos(
  raw: RawTrabajos,
  imageExists: (path: string) => boolean = () => true,
  videoExists: (path: string) => boolean = () => true,
): Trabajos {
  const issues: string[] = [];

  function parse<S extends z.ZodType>(schema: S, value: unknown, label: string): z.output<S> | undefined {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    const detail = result.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`).join('; ');
    issues.push(`${label}: ${detail}`);
    return undefined;
  }

  function checkMedia(media: Media[], label: string) {
    for (const src of media.flatMap(fotosDe)) {
      if (!imageExists(src)) issues.push(`${label}: no existe la foto "${src}" en src/assets/trabajos/`);
    }
    for (const m of media) {
      if (m.type === 'video' && !videoExists(m.src)) issues.push(`${label}: no existe el video "${m.src}" en public/media/`);
    }
  }

  function parseFiles<T extends { slug: string }>(files: RawFile[], schema: z.ZodType<T>, folder: string, mediaOf: (x: T) => Media[]): T[] {
    const seen = new Set<string>();
    return files.flatMap(({ file, data }) => {
      const label = `${folder}/${file}`;
      const item = parse(schema, data, label);
      if (!item) return [];
      if (seen.has(item.slug)) issues.push(`${label}: slug repetido "${item.slug}"`);
      seen.add(item.slug);
      checkMedia(mediaOf(item), label);
      return [item];
    });
  }

  const page = parse(trabajosPageSchema, raw.page, 'pages/trabajos.json');
  const rubros = parseFiles<Rubro>(raw.rubros, rubroSchema, 'rubros', (r) => (r.media ? [r.media] : []));
  const destacados = parseFiles<Destacado>(raw.destacados, destacadoSchema, 'destacados', (d) => d.media);
  const galeria = parse(galeriaSchema, raw.galeria, 'galeria.json');
  if (galeria) checkMedia(galeria, 'galeria.json');

  if (issues.length || !page || !galeria) {
    throw new Error('Datos de Trabajos con errores:\n- ' + issues.join('\n- '));
  }
  return { page, rubros: [...rubros].sort(byOrder), destacados: [...destacados].sort(byOrder), galeria };
}

const files = (glob: Record<string, unknown>): RawFile[] =>
  Object.entries(glob).map(([path, data]) => ({ file: path.split('/').pop()!, data }));

const rubroFiles = import.meta.glob('/src/content/trabajos/rubros/*.json', { eager: true, import: 'default' });
const destacadoFiles = import.meta.glob('/src/content/trabajos/destacados/*.json', { eager: true, import: 'default' });
// Las fotos se buscan directo en la carpeta (sin importarlas acá). Se corre siempre desde la carpeta web.
const imageExists = (path: string) => existsSync(resolve('src/assets/trabajos', path));
const videoExists = (path: string) => existsSync(resolve('public/media', path));

let cached: Trabajos | undefined;

export function getTrabajos(): Trabajos {
  cached ??= parseTrabajos(
    { page: pageData, rubros: files(rubroFiles), destacados: files(destacadoFiles), galeria: galeriaData },
    imageExists,
    videoExists,
  );
  return cached;
}
