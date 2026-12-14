// Lo que pasa con el dibujo que sube la persona, todo en su navegador (no se sube a ningún servidor):
// se achica, se le saca el fondo si es liso, y al final se arma la foto de la prenda con el dibujo puesto.
import { cajaVisible, quitarFondo, type Pixeles, type Resultado } from './fondo';
import { PRENDAS, type Caja, type Vista } from './prendas';

export type Dibujo = { original: string; sinFondo: string | null; resultado: Resultado };

const LADO_MAX = 1200; // px: más grande no se nota en la vista previa y tarda más
export const PESO_MAX = 20 * 1024 * 1024;

const aBlob = (c: HTMLCanvasElement) => new Promise<Blob>((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('blob'))), 'image/png'));

function cargar(src: string) {
  return new Promise<HTMLImageElement>((ok, mal) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => ok(img);
    img.onerror = () => mal(new Error('imagen'));
    img.src = src;
  });
}

export async function prepararDibujo(file: File): Promise<Dibujo> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') throw new Error('tipo');
  if (file.size > PESO_MAX) throw new Error('pesada');
  const url = URL.createObjectURL(file);
  let img: HTMLImageElement;
  try { img = await cargar(url); } finally { URL.revokeObjectURL(url); }
  const k = Math.min(1, LADO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k));
  c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('imagen');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const pix = ctx.getImageData(0, 0, c.width, c.height);
  const copia = new ImageData(new Uint8ClampedArray(pix.data), c.width, c.height);
  const resultado = quitarFondo(pix);
  // Ya sin fondo de fábrica: se recorta el aire transparente de alrededor.
  if (!resultado.quitado) {
    const original = URL.createObjectURL(await recortado(resultado.motivo === 'transparente' ? copia : null, c));
    return { original, sinFondo: null, resultado };
  }
  const original = URL.createObjectURL(await aBlob(c));
  return { original, sinFondo: URL.createObjectURL(await recortado(pix, c)), resultado };
}

// La imagen recortada a lo que se ve (sin el aire transparente de alrededor). Sin píxeles, la imagen tal cual.
async function recortado(pix: Pixeles | null, lienzo: HTMLCanvasElement): Promise<Blob> {
  const caja = pix && cajaVisible(pix);
  if (!pix || !caja) return aBlob(lienzo);
  const [x, y, w, h] = caja;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d')!.putImageData(new ImageData(pix.data as Uint8ClampedArray<ArrayBuffer>, pix.width, pix.height), -x, -y);
  return aBlob(c);
}

// El dibujo entra entero en la zona, centrado (sin deformarse).
export function encajar(caja: Caja, ancho: number, alto: number): Caja {
  const [x, y, w, h] = caja;
  const k = Math.min(w / ancho, h / alto);
  return [x + (w - ancho * k) / 2, y + (h - alto * k) / 2, ancho * k, alto * k];
}

type Lado = { vista: Vista; base: string; zonas: string[] };

// La foto que se guarda para mandar por WhatsApp: cada lado de la prenda que lleva dibujo, uno al lado del otro.
export async function armarFoto(prenda: string, lados: Lado[], dibujo: string, titulo: string): Promise<Blob> {
  const ESCALA = 2.4; // 200 x 220 → 480 x 528 por lado
  const MARGEN = 40;
  const c = document.createElement('canvas');
  c.width = lados.length * 200 * ESCALA + (lados.length + 1) * MARGEN;
  c.height = 220 * ESCALA + MARGEN * 2 + 60;
  const ctx = c.getContext('2d')!;
  const fondo = ctx.createLinearGradient(0, 0, c.width, c.height);
  fondo.addColorStop(0, '#1a0b2e');
  fondo.addColorStop(1, '#050505');
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, c.width, c.height);
  const dib = await cargar(dibujo);
  for (const [i, lado] of lados.entries()) {
    const ox = MARGEN + i * (200 * ESCALA + MARGEN);
    ctx.drawImage(await cargar(lado.base), ox, MARGEN, 200 * ESCALA, 220 * ESCALA);
    for (const z of lado.zonas) {
      const caja = PRENDAS[prenda]?.zonas[lado.vista][z];
      if (!caja) continue;
      const [x, y, w, h] = encajar(caja, dib.naturalWidth, dib.naturalHeight);
      ctx.drawImage(dib, ox + x * ESCALA, MARGEN + y * ESCALA, w * ESCALA, h * ESCALA);
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(`UNICUM · ${titulo}`, MARGEN, c.height - MARGEN);
  return aBlob(c);
}
