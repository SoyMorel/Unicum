// Fotos reales de las prendas (las manda el dueño, ver src/assets/armador/LEEME.md). Si no hay foto, se usa el dibujo.
import type { Vista } from './prendas';

const archivos = import.meta.glob<string>('../../assets/armador/*.{png,webp}', { eager: true, query: '?url', import: 'default' });

export function fotoDe(prenda: string, color: string, vista: Vista): string | undefined {
  const nombre = `${prenda}-${color}-${vista === 'front' ? 'frente' : 'espalda'}`;
  const clave = Object.keys(archivos).find((p) => /\/([^/]+)\.(png|webp)$/.exec(p)?.[1] === nombre);
  return clave ? archivos[clave] : undefined;
}
