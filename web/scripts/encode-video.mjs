// Prepara un video de fondo para una historia paso a paso: sin audio, fluido y liviano.
// Uso: npm run video -- ../img/vid1.mp4 remera [--fps 60]
//   --fps 60  genera cuadros intermedios (interpolación) para llegar a 60 cuadros por segundo. Tarda varios minutos.
// Genera en public/video/:
//   <nombre>-desktop.av1.mp4 / -mobile.av1.mp4  AV1: lo más liviano (Chrome, Edge, Firefox, Safari con AV1)
//   <nombre>-desktop.mp4     / -mobile.mp4      H.264: para los navegadores que no tienen AV1
//   <nombre>-poster.webp                        imagen mientras carga
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import ffmpeg from 'ffmpeg-static';

const args = process.argv.slice(2);
const fpsIndex = args.indexOf('--fps');
const fps = fpsIndex >= 0 ? Number(args.splice(fpsIndex, 2)[1]) : 0;
const [input, nameArg] = args;
if (!input || (fpsIndex >= 0 && !(fps > 0))) {
  console.error('Uso: npm run video -- <archivo.mp4> [nombre] [--fps 60]');
  process.exit(1);
}
const name = nameArg ?? basename(input, extname(input)).toLowerCase();
const out = 'public/video';
mkdirSync(out, { recursive: true });

const run = (src, params) => execFileSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, ...params], { stdio: 'inherit' });

// 1) Opcional: cuadros intermedios para más fluidez (se calculan una sola vez, en alta resolución).
let source = input;
if (fps) {
  source = join(tmpdir(), `${name}-${fps}fps.mp4`);
  console.log(`Generando cuadros intermedios a ${fps} fps…`);
  run(input, ['-vf', `scale=2560:-2:flags=lanczos,minterpolate=fps=${fps}:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1`, '-an', '-c:v', 'libx264', '-crf', '10', '-preset', 'medium', source]);
}

// Recorte al centro, sirva el original horizontal o vertical. En celular es 4:5 para que la prenda entre completa.
const landscape = "crop='min(iw,ih*16/9)':'min(ih,iw*9/16)',scale=1920:1080:flags=lanczos";
const portrait = "crop='min(iw,ih*4/5)':'min(ih,iw*5/4)',scale=1080:1350:flags=lanczos";
// Fotograma clave cada 30 cuadros: el video se reproduce entre pasos (no salta cuadro a cuadro),
// y al rebobinar entre pasos igual responde rápido.
const common = ['-an', '-pix_fmt', 'yuv420p', '-g', '30', '-keyint_min', '30', '-movflags', '+faststart'];
// H.264 con ajuste para escenas oscuras (evita el "cuadriculado" en negros y degradés).
const h264 = (crf) => [...common, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'film', '-x264-params', 'aq-mode=3', '-sc_threshold', '0', '-crf', String(crf)];
const av1 = (crf) => [...common, '-c:v', 'libaom-av1', '-cpu-used', '4', '-row-mt', '1', '-tiles', '2x2', '-crf', String(crf), '-b:v', '0'];

console.log('Comprimiendo (AV1 tarda unos minutos)…');
run(source, ['-vf', landscape, ...h264(23), `${out}/${name}-desktop.mp4`]);
run(source, ['-vf', portrait, ...h264(25), `${out}/${name}-mobile.mp4`]);
run(source, ['-vf', landscape, ...av1(34), `${out}/${name}-desktop.av1.mp4`]);
run(source, ['-vf', portrait, ...av1(36), `${out}/${name}-mobile.av1.mp4`]);
// El primer cuadro suele ser negro (fundido de entrada): la portada sale del segundo 1,5.
run(source, ['-ss', '1.5', '-vf', landscape, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', `${out}/${name}-poster.webp`]);

if (fps) rmSync(source, { force: true });
for (const f of ['desktop.av1.mp4', 'desktop.mp4', 'mobile.av1.mp4', 'mobile.mp4', 'poster.webp']) {
  const size = statSync(`${out}/${name}-${f}`).size;
  console.log(`${name}-${f}: ${(size / 1024 / 1024).toFixed(2)} MB`);
}
