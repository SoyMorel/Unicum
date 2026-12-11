// Baja las fotos de RELLENO de Unsplash (licencia libre) a src/assets/trabajos/relleno/ y escribe CREDITOS.md.
// Se corre una sola vez, desde la carpeta web:  node scripts/fetch-placeholders.mjs
// Cuando lleguen las fotos reales de UNICUM, se reemplazan y esta carpeta se borra.
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const OUT = 'src/assets/trabajos/relleno';
// nombre de archivo → id de la foto en images.unsplash.com y de qué es.
const PHOTOS = {
  'remeras.jpg': ['photo-1576871337622-98d48d1cf531', 'Remeras negras colgadas'],
  'gorras.jpg': ['photo-1588850561407-ed78c282e89b', 'Gorra blanca'],
  'chombas.jpg': ['photo-1720514496268-44bb31c03815', 'Tres chombas'],
  'empresas.jpg': ['photo-1748111405983-d1b10316eb83', 'Equipo posando con la misma camiseta'],
  'almohadones.jpg': ['photo-1538577880403-f9998e75dd06', 'Almohadones sobre un sillón'],
  'banderas.jpg': ['photo-1753187075609-f442713e1ba7', 'Hinchada con banderas y humo'],
  'show-1.jpg': ['photo-1603910234616-3b5f4a6be2b4', 'Público de un show con papelitos violetas'],
  'show-2.jpg': ['photo-1590721791974-d6c8ca43f6bc', 'Siluetas con las manos arriba en un show'],
  'club-1.jpg': ['photo-1753187075812-45d1d019ba21', 'Hinchas con una bandera'],
  'club-2.jpg': ['photo-1781194541387-2b148ef6869e', 'Camisetas en maniquíes'],
  'taller-1.jpg': ['photo-1558705232-4e2c245163e5', 'Persona sosteniendo una pantalla de estampado'],
  'taller-2.jpg': ['photo-1773525912476-213bff96b8a4', 'Máquina de estampado con tinta amarilla'],
  'galeria-1.jpg': ['photo-1618354691373-d851c5c3a990', 'Remera negra'],
  'galeria-2.jpg': ['photo-1678872844677-d650b788709b', 'Remera con diseño colorido'],
  'galeria-3.jpg': ['photo-1560774358-d727658f457c', 'Gorra bordada'],
  'galeria-4.jpg': ['photo-1625910513399-c9fcba54338c', 'Chomba negra'],
  'galeria-5.jpg': ['photo-1773525912493-cdb088d19d64', 'Estantes con tintas de colores'],
  'galeria-6.jpg': ['photo-1763694333990-aa6860e6da63', 'Dos almohadones'],
  'galeria-7.jpg': ['photo-1565035010268-a3816f98589a', 'Público frente al escenario'],
  'galeria-8.jpg': ['photo-1654570818480-54524bf0186b', 'Remera negra con logo azul'],
};

await mkdir(OUT, { recursive: true });
const lines = [
  '# Créditos de las fotos y videos de relleno',
  '',
  'Fotos de [Unsplash](https://unsplash.com/license) (licencia libre, sin atribución obligatoria). Son **provisorias**:',
  'se reemplazan por las fotos reales de UNICUM.',
  '',
  '| Archivo | Foto | Qué es |',
  '|---|---|---|',
];
for (const [file, [id, what]] of Object.entries(PHOTOS)) {
  const url = `https://images.unsplash.com/${id}?w=1600&q=80&fm=jpg&fit=max`;
  lines.push(`| relleno/${file} | ${url.split('?')[0]} | ${what} |`);
  if (existsSync(`${OUT}/${file}`)) continue;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  await writeFile(`${OUT}/${file}`, Buffer.from(await res.arrayBuffer()));
  console.log('bajada', file);
}
await writeFile('src/content/trabajos/CREDITOS.md', lines.join('\n') + '\n');
