// /og.png: la imagen que aparece al compartir un link del sitio (WhatsApp, Instagram, Google): el logo sobre el
// degradé de la marca, en el tamaño que piden las redes (1200 × 630). Se arma una sola vez, al construir el sitio.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { resolve } from 'node:path';

const W = 1200;
const H = 630;
const background = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="v" cx="12%" cy="10%" r="75%"><stop offset="0" stop-color="#3d0066"/><stop offset="1" stop-color="#3d0066" stop-opacity="0"/></radialGradient>
    <radialGradient id="b" cx="95%" cy="15%" r="70%"><stop offset="0" stop-color="#0022ff" stop-opacity="0.75"/><stop offset="1" stop-color="#0022ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="m" cx="45%" cy="110%" r="70%"><stop offset="0" stop-color="#ff0066" stop-opacity="0.6"/><stop offset="1" stop-color="#ff0066" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="#050505"/>
  <rect width="100%" height="100%" fill="url(#v)"/><rect width="100%" height="100%" fill="url(#b)"/><rect width="100%" height="100%" fill="url(#m)"/>
</svg>`;

export const GET: APIRoute = async () => {
  // Se corre siempre desde la carpeta web (build y modo local).
  const logoPath = resolve('src/assets/brand/Logo.png');
  const logo = await sharp(logoPath).resize({ height: 400 }).toBuffer();
  const image = await sharp(Buffer.from(background))
    .composite([{ input: logo, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toBuffer();
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/png' } });
};
