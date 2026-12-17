import { readFileSync } from 'node:fs';
import { readdir, readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

// El dominio final sale de src/data/site.json ("url"). Mientras esté vacío no hay mapa del sitio (necesita el dominio).
const siteUrl = JSON.parse(readFileSync(new URL('./src/data/site.json', import.meta.url), 'utf8')).url || undefined;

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

// Página de pendientes (/pendientes): solo existe con "npm run dev", nunca en el sitio publicado.
const devOnlyPages = () => ({
  name: 'unicum:dev-only-pages',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev') return;
      injectRoute({ pattern: '/pendientes', entrypoint: './src/dev/pendientes.astro' });
    },
  },
});

export default defineConfig({
  site: siteUrl,
  integrations: [
    react(),
    removeUnusedOriginals(),
    devOnlyPages(),
    // Mapa del sitio para Google (sitemap-index.xml): todas las páginas, menos la imagen para compartir.
    ...(siteUrl ? [sitemap({ filter: (page) => !page.endsWith('/og.png'), lastmod: new Date() })] : []),
  ],
  // 127.0.0.1 fijo: en Windows "localhost" a veces queda solo en IPv6 (::1) y el navegador no lo encuentra.
  // Sigue siendo solo de esta compu (no se expone a la red).
  server: { port: 4321, host: '127.0.0.1' },
  // El CSS es chico: va dentro del HTML y no bloquea el primer pintado.
  build: { inlineStylesheets: 'always', format: 'file' },
  // Bitácora 61: una sola dirección por página, sin barra al final (/destacados), igual en los links, la dirección
  // oficial (canonical), el mapa del sitio y llms.txt. Con format 'file' sale destacados.html y Netlify la sirve en
  // /destacados sin redirigir.
  trailingSlash: 'never',
});
