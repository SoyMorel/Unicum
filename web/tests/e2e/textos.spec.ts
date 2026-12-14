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
      // El usuario de Instagram (unicum.merch) es un nombre, no un texto de la página: no cuenta.
      return [document.body.innerText.replace(/@?unicum\.merch/gi, ''), document.title, document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '', ocultos].join('\n');
    });
    for (const p of PROHIBIDAS) expect(texto, `${url} dice ${p}`).not.toMatch(p);
  });
}

// Bitácora 37: arreglos de la segunda revisión.
test('preguntas frecuentes: dice que no hay mínimo', async ({ page }) => {
  await prepare(page);
  await page.goto('/preguntas-frecuentes');
  await expect(page.getByText('¿Tengo que pedir muchas?')).toBeVisible();
});

test('los mensajes de WhatsApp arrancan con "¡Hola Unicum!"', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  const textos = await page.locator('a[href^="https://wa.me/"]').evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).searchParams.get('text') ?? ''));
  expect(textos.length).toBeGreaterThan(3);
  for (const t of textos) expect(t.startsWith('¡Hola Unicum!')).toBe(true);
});

test('el armador no dibuja flechitas (ni en el desplegable)', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado#armador');
  const bg = await page.locator('.builder__select').first().evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(bg).not.toContain('svg');
});

test('en celular, todos los pasos de "El proceso" van alineados a la izquierda', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo celular');
  await prepare(page);
  await page.goto('/personalizado');
  const al = await page.locator('article[data-chapter]').evaluateAll((els) => els.map((e) => getComputedStyle(e).textAlign));
  for (const a of al) expect(['left', 'start']).toContain(a);
});
