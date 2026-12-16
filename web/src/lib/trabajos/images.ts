import type { ImageMetadata } from 'astro';
import type { Media } from './schema';

// Las fotos de Trabajos viven en src/assets/trabajos/ y los datos las nombran por su ruta ahí adentro
// ("real/remera-bohemios.jpg"). Esto las convierte en imágenes que Astro optimiza.
const images = import.meta.glob<{ default: ImageMetadata }>('/src/assets/trabajos/**/*.{jpg,jpeg,png,webp}', { eager: true });

export function trabajoImage(src: string): ImageMetadata {
  const found = images[`/src/assets/trabajos/${src}`];
  if (!found) throw new Error(`No existe la foto "${src}" en src/assets/trabajos/`);
  return found.default;
}

// La foto que representa un medio: la foto misma o el póster del video.
export const mediaImage = (m: Media): ImageMetadata => trabajoImage(m.type === 'image' ? m.src : m.poster);
