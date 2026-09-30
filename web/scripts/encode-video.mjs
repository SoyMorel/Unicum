// Prepara un video para el fondo con scroll: sin audio, liviano y fácil de "rebobinar".
// Uso: npm run video -- ../img/SCALONETA.mp4 scaloneta
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { basename, extname } from 'node:path';
import ffmpeg from 'ffmpeg-static';

const [, , input, nameArg] = process.argv;
if (!input) {
  console.error('Uso: npm run video -- <archivo.mp4> [nombre]');
  process.exit(1);
}
const name = nameArg ?? basename(input, extname(input)).toLowerCase();
const out = 'public/video';
mkdirSync(out, { recursive: true });

const run = (args) => execFileSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', input, ...args], { stdio: 'inherit' });
// Fotograma clave cada 3 cuadros: al mover el video con el scroll cada salto es rápido (más fluido).
// aq-mode=3 + tune film: cuida los negros y degradés (en videos oscuros evita el efecto "cuadriculado").
const h264 = ['-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-tune', 'film', '-x264-params', 'aq-mode=3', '-g', '3', '-keyint_min', '3', '-sc_threshold', '0', '-movflags', '+faststart'];
// Se respetan los cuadros por segundo del original (si viene interpolado a 45 o 60, más fluido).
// Recorte al centro, sirva el original horizontal o vertical. En celular es 4:5 (no 9:16) para que la prenda entre completa.
const landscape = "crop='min(iw,ih*16/9)':'min(ih,iw*9/16)',scale=1920:1080:flags=lanczos";
const portrait = "crop='min(iw,ih*4/5)':'min(ih,iw*5/4)',scale=1080:1350:flags=lanczos";

run([...h264, '-vf', landscape, '-crf', '22', `${out}/${name}-desktop.mp4`]);
run([...h264, '-vf', portrait, '-crf', '24', `${out}/${name}-mobile.mp4`]);
// El primer cuadro suele ser negro (fundido de entrada): la portada sale del segundo 1,5.
run(['-ss', '1.5', '-vf', landscape, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', `${out}/${name}-poster.webp`]);

for (const f of ['desktop.mp4', 'mobile.mp4', 'poster.webp']) {
  const size = statSync(`${out}/${name}-${f}`).size;
  console.log(`${name}-${f}: ${(size / 1024 / 1024).toFixed(2)} MB`);
}
