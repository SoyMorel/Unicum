import { test, expect } from '@playwright/test';
import { prepare } from './helpers';

// Pedido del dueño (bitácora 36): todos los textos de todas las páginas, tan claros que los entienda un nene de 5 años.
// Sin palabras técnicas ni de jerga, y sin cosas que ya no son ciertas (UNICUM trabaja solo por pedido, sin precios en
// la página, y cobra una parte al empezar y el resto al entregar).
const PROHIBIDAS: RegExp[] = [
  /\bDTF\b/, /\bPNG\b/, /contra entrega/i, /\bmerch\b/i, /\bfilm\b/i, /cabezal/i, /adhesivo/i, /escatim/i, /plasmando/i,
  /mutaron/i, /ediciones? limitadas?/i, /para hecho en/i, /tiempo récord/i, /cuartea/i, /precio desde/i, /tamaño real/i,
  /\bmanija/i, /\bagite\b/i, /otra liga/i, /bancar/i, /descartable/i,
];

for (const url of ['/', '/destacados', '/personalizado', '/nosotros', '/preguntas-frecuentes', '/no-existe']) {
  test(`${url}: textos simples, sin palabras técnicas`, async ({ page }) => {
    await prepare(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(url);
    const texto = await page.evaluate(() => {
      document.querySelectorAll('details').forEach((d) => { d.open = true; });
      const ocultos = [...document.querySelectorAll('[hidden]')].map((e) => e.textContent ?? '').join(' ');
      return [document.body.innerText, document.title, document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '', ocultos].join('\n');
    });
    for (const p of PROHIBIDAS) expect(texto, `${url} dice ${p}`).not.toMatch(p);
  });
}
