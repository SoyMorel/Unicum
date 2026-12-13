import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Pasada de celular (bitácora 21, skill mobile-native). En un celular no hay mouse: el primer toque "pega" el
// :hover y el botón queda levantado o agrandado hasta tocar en otro lado. Todo :hover que mueve algo va dentro de
// @media (hover: hover) and (pointer: fine); en celular la respuesta al toque la da :active.
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'dev' ? [] : files(join(dir, e.name))) : /\.(astro|css)$/.test(e.name) ? [join(dir, e.name)] : []);
const lines = files('src').flatMap((f) => readFileSync(f, 'utf8').split('\n').map((l, i) => ({ f, n: i + 1, l })));

describe('celular', () => {
  it('ningún :hover que mueve o agranda queda pegado en pantallas táctiles', () => {
    const pegados = lines.filter(({ l }) => /:hover/.test(l) && /transform:(?!\s*none)/.test(l) && !/@media \(hover: hover\)/.test(l))
      .map(({ f, n }) => `${f}:${n}`);
    expect(pegados).toEqual([]);
  });

  it('sin el destello gris al tocar, y los toques responden sin esperar el doble toque', () => {
    const css = readFileSync('src/styles/global.css', 'utf8');
    expect(css).toMatch(/-webkit-tap-highlight-color:\s*transparent/);
    expect(css).toMatch(/touch-action:\s*manipulation/);
  });

  it('los campos de texto tienen al menos 16px en pantallas táctiles (si no, el iPhone hace zoom y no vuelve)', () => {
    expect(readFileSync('src/styles/global.css', 'utf8')).toMatch(/@media \(pointer: coarse\)[^}]*input, textarea, select[^}]*font-size:\s*max\(16px/);
  });

  it('el contenido respeta la isla/muesca y la barra de inicio del iPhone', () => {
    const layout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
    expect(layout).toMatch(/viewport-fit=cover/);
    expect(readFileSync('src/components/WhatsAppFloat.astro', 'utf8')).toMatch(/env\(safe-area-inset-bottom/);
    expect(readFileSync('src/components/Nav.astro', 'utf8')).toMatch(/env\(safe-area-inset-top/);
  });
});
