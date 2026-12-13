import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// El minificador de CSS (lightningcss, de Vite) trata "backdrop-filter" seguido de "-webkit-backdrop-filter" como
// si el segundo pisara al primero y deja solo el de Safari: en Chrome el vidrio esmerilado desaparecía en el sitio
// publicado (bitácora 21). Regla: escribir solo "backdrop-filter"; el minificador agrega el de Safari solo.
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.(astro|css|tsx?)$/.test(e.name) ? [join(dir, e.name)] : []);

describe('vidrio esmerilado', () => {
  it('nadie escribe -webkit-backdrop-filter a mano (el build se lo comería a Chrome)', () => {
    const offenders = files('src').filter((f) => !f.includes(`${join('src', 'dev')}`) && /-webkit-backdrop-filter/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
