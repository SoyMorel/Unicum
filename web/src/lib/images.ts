import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/products/**/*.{png,jpg,jpeg,webp}', { eager: true });

export type ResponsiveImage = { src: string; srcset: string; sizes: string; width: number; height: number };

async function productImage(path: string, widths: number[], sizes: string): Promise<ResponsiveImage> {
  const mod = files[`/src/assets/products/${path}`];
  if (!mod) throw new Error(`Imagen no encontrada: src/assets/products/${path}`);
  const img = await getImage({ src: mod.default, widths, sizes, format: 'webp', quality: 78 });
  // Las medidas salen del resultado: leerlas del original hace que Astro copie el PNG pesado al build.
  const width = Number(img.attributes.width);
  const height = Number(img.attributes.height);
  return { src: img.src, srcset: img.srcSet.attribute, sizes, width, height };
}

export const cardImage = (path: string) =>
  productImage(path, [320, 480, 640, 800], '(max-width: 640px) 78vw, 320px');

export const thumbImage = async (path: string) => (await productImage(path, [120], '60px')).src;
