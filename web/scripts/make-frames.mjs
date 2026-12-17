// Convierte un video en una secuencia de cuadros para frameSequence.ts (avanza con el scroll; hoy guardada, sin uso).
// Uso (desde la carpeta web):  node scripts/make-frames.mjs <video> <nombre> [segundoInicio] [segundoFin]
// Genera public/media/seq/<nombre>/mobile/ (60 cuadros, 720 px de alto) y desktop/ (120 cuadros, 1280 px de ancho),
// en AVIF, más manifest.json { count, width, height } en cada carpeta, y el primer cuadro en
// src/assets/trabajos/seq/<nombre>-first.jpg (se muestra como imagen normal: es lo primero que se ve).
// Necesita ffmpeg instalado (https://ffmpeg.org). Si no está, avisa y termina.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, readdir, rm, writeFile, stat } from 'node:fs/promises';

const [video, name, from = '0', to] = process.argv.slice(2);
if (!video || !name || !/^[a-z0-9-]+$/.test(name)) {
  console.error('Uso: node scripts/make-frames.mjs <video> <nombre-en-minusculas> [inicio] [fin]');
  process.exit(1);
}
if (spawnSync('ffmpeg', ['-version']).status !== 0) {
  console.error('Falta ffmpeg. Instalalo (por ejemplo: winget install Gyan.FFmpeg) y volvé a correr el script.');
  process.exit(1);
}

const duration = Number(to ?? execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).toString().trim()) - Number(from);

// mobile: vertical 720×1280 (recorte centrado); desktop: 1280×720.
const SETS = {
  mobile: { count: 60, width: 720, height: 1280, crf: 34 },
  desktop: { count: 120, width: 1280, height: 720, crf: 32 },
};

for (const [set, s] of Object.entries(SETS)) {
  const dir = `public/media/seq/${name}/${set}`;
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const fps = s.count / duration;
  const vf = `fps=${fps},scale=${s.width}:${s.height}:force_original_aspect_ratio=increase,crop=${s.width}:${s.height}`;
  execFileSync('ffmpeg', ['-v', 'error', '-ss', from, '-t', String(duration), '-i', video, '-vf', vf,
    '-frames:v', String(s.count), '-c:v', 'libaom-av1', '-still-picture', '1', '-crf', String(s.crf), '-cpu-used', '6',
    // -f image2: un archivo por cuadro (si no, ffmpeg arma un solo AVIF animado).
    '-f', 'image2', '-start_number', '0', `${dir}/%04d.avif`], { stdio: 'inherit' });
  const files = (await readdir(dir)).filter((f) => f.endsWith('.avif'));
  await writeFile(`${dir}/manifest.json`, JSON.stringify({ count: files.length, width: s.width, height: s.height }) + '\n');
  let bytes = 0;
  for (const f of files) bytes += (await stat(`${dir}/${f}`)).size;
  console.log(`${set}: ${files.length} cuadros, ${(bytes / 1024).toFixed(0)} KB en total`);
}

// Primer cuadro como foto (Astro lo optimiza y lo sirve como imagen prioritaria).
await mkdir('src/assets/trabajos/seq', { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', from, '-i', video, '-frames:v', '1', '-q:v', '2', `src/assets/trabajos/seq/${name}-first.jpg`]);
console.log(`primer cuadro: src/assets/trabajos/seq/${name}-first.jpg`);
