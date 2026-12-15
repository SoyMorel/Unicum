import { test, expect } from '@playwright/test';
import { prepare } from './helpers';

// Pedido del dueño (bitácora 36): todos los textos de todas las páginas, tan claros que los entienda un nene de 5 años.
// Sin palabras técnicas ni de jerga, y sin cosas que ya no son ciertas (UNICUM trabaja solo por pedido, sin precios en
// la página, y cobra una parte al empezar y el resto al entregar).
const PROHIBIDAS: RegExp[] = [
  /\bDTF\b/, /\bPNG\b/, /contra entrega/i, /\bmerch\b/i, /\bfilm\b/i, /cabezal/i, /adhesivo/i, /escatim/i, /plasmando/i,
  /mutaron/i, /ediciones? limitadas?/i, /para hecho en/i, /tiempo récord/i, /cuartea/i, /precio desde/i, /tamaño real/i,
  /\bmanija/i, /\bagite\b/i, /otra liga/i, /bancar/i, /descartable/i,
  // Bitácora 41: el dueño no sabe cuánto dura el estampado, así que la página no lo promete.
  /aguanta lavado/i, /dura mucho/i, /no se deforma/i,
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

// Bitácora 40: respuestas del dueño, escritas simples y con tono de persona.
test('preguntas frecuentes: retiro, pagos, talles, cuidado y las nuevas', async ({ page }) => {
  await prepare(page);
  await page.goto('/preguntas-frecuentes');
  for (const q of ['¿Dónde retiro mi pedido? ¿Hacen envíos?', '¿Qué talles tienen?', '¿De qué tela son y cómo las cuido?',
    '¿Hacen bordados?', '¿Puedo traer mi propia prenda?', '¿Mi dibujo puede tener muchos colores?', '¿Hacen factura?', '¿Cuándo me contestan?']) {
    await expect(page.getByText(q, { exact: true })).toBeVisible();
  }
  const texto = await page.locator('main').evaluate((m) => m.textContent ?? '');
  expect(texto).toContain('Villa Crespo');
  expect(texto).toContain('No tenemos posnet');
  expect(texto).toContain('5XL');
  expect(texto).not.toMatch(/XXXL/);
});

test('el armador ofrece talles hasta el 5XL', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado#armador');
  const b = page.locator('[data-builder]');
  await b.scrollIntoViewIfNeeded();
  for (const t of ['3XL', '4XL', '5XL']) await expect(b.locator('label').filter({ hasText: new RegExp(`^${t}$`) })).toHaveCount(1);
});
