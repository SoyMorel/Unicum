// Fotos reales de las prendas (las manda el dueño, ver src/assets/armador/LEEME.md). Si no hay foto, se usa el dibujo.
import { siluetaSvg, type Vista } from './prendas';

const archivos = import.meta.glob<string>('../../assets/armador/*.{png,webp}', { eager: true, query: '?url', import: 'default' });

function fotoDe(prenda: string, color: string, vista: Vista): string | undefined {
  const nombre = `${prenda}-${color}-${vista === 'front' ? 'frente' : 'espalda'}`;
  const clave = Object.keys(archivos).find((p) => /\/([^/]+)\.(png|webp)$/.exec(p)?.[1] === nombre);
  return clave ? archivos[clave] : undefined;
}

// La imagen de la prenda para la vista previa y la foto que se guarda: la foto real o, si no hay, el dibujo de muestra.
export function imagenBase(prenda: string, color: { id: string; hex: string }, vista: Vista): string {
  return fotoDe(prenda, color.id, vista)
    ?? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(siluetaSvg(prenda, vista, color.hex))}`;
}
