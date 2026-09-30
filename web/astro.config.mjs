import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
  server: { port: 4321 },
  // El CSS es chico: va dentro del HTML y no bloquea el primer pintado.
  build: { inlineStylesheets: 'always' },
});
