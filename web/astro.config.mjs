import { readdir, readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Astro borra las fotos originales después de optimizarlas, pero en Windows a veces no puede (el archivo
// sigue abierto) y quedan en el sitio final sin que ninguna página las use. Esto las saca al terminar el build.
const removeUnusedOriginals = () => ({
  name: 'unicum:remove-unused-originals',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      const assets = join(root, '_astro');
      const files = await readdir(root, { recursive: true });
      const texts = await Promise.all(files.filter((f) => /\.(html|js|css|json|xml)$/.test(f)).map((f) => readFile(join(root, f), 'utf8')));
      const all = texts.join('\n');
      for (const name of await readdir(assets)) {
        if (!/\.(png|jpe?g)$/i.test(name) || all.includes(name)) continue;
        await unlink(join(assets, name));
        logger.info(`sin uso, borrada: _astro/${name}`);
      }
    },
  },
});

export default defineConfig({
  integrations: [react(), removeUnusedOriginals()],
  server: { port: 4321 },
  // El CSS es chico: va dentro del HTML y no bloquea el primer pintado.
  build: { inlineStylesheets: 'always' },
});
