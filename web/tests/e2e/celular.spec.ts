import { test, expect, type Page } from '@playwright/test';
import { prepare } from './helpers';

// Bitácora 41: revisión de todas las páginas en celular (Pixel 7, iPhone SE y iPhone grande). Nada tapado por el botón
// verde de WhatsApp, botones cómodos para el dedo y textos que se leen bien.
// El celular más angosto (iPhone SE: 320 x 568), con Chrome. Corre una sola vez (en el proyecto "mobile").
test.use({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'mobile', 'una sola vez'); });

const PAGINAS = ['/', '/destacados', '/personalizado', '/nosotros', '/preguntas-frecuentes', '/no-existe'];
const tapa = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

async function abajoDeTodo(page: Page) {
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(600);
}

for (const url of PAGINAS) {
  test(`${url}: al final de la página, el botón de WhatsApp no tapa ningún link del pie`, async ({ page }) => {
    await prepare(page);
    await page.goto(url);
    await abajoDeTodo(page);
    const choques = await page.evaluate(() => {
      const wa = document.querySelector('.wa')!.getBoundingClientRect();
      return [...document.querySelectorAll('footer a, footer button')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width && r.left < wa.right && wa.left < r.right && r.top < wa.bottom && wa.top < r.bottom;
      }).map((el) => el.textContent?.trim());
    });
    expect(choques).toEqual([]);
  });

  test(`${url}: los links del pie se tocan fácil (44 px de alto)`, async ({ page }) => {
    await prepare(page);
    await page.goto(url);
    const altos = await page.locator('footer .footer__link').evaluateAll((ls) => ls.map((l) => Math.round(l.getBoundingClientRect().height)));
    for (const h of altos) expect(h).toBeGreaterThanOrEqual(44);
  });
}

test('el botón "Ver trabajos destacados" no queda debajo del botón de WhatsApp al terminar la galería', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  // El final de la galería: el punto donde termina su scroll libre.
  await page.evaluate(() => { const m = document.querySelector('.trabajos__more')!; window.scrollTo({ top: m.getBoundingClientRect().bottom + scrollY - innerHeight, behavior: 'instant' }); });
  await page.waitForTimeout(400);
  const [boton, wa] = await Promise.all([page.locator('.trabajos__more a').boundingBox(), page.locator('.wa').boundingBox()]);
  expect(tapa(boton as unknown as DOMRect, { left: wa!.x, right: wa!.x + wa!.width, top: wa!.y, bottom: wa!.y + wa!.height } as DOMRect)).toBe(false);
});

test('armador: Frente y Espalda se tocan fácil', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado#armador');
  for (const n of ['Frente', 'Espalda']) {
    const b = await page.locator('.builder__views').getByRole('button', { name: n }).boundingBox();
    expect(b!.height).toBeGreaterThanOrEqual(44);
  }
});

test('rubros: los nombres se tocan fácil', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-rubros]')!.offsetTop));
  await expect(page.locator('[data-rubros]')).toHaveClass(/is-swipe/);
  const b = await page.locator('[data-rubro-step] button').first().boundingBox();
  expect(b!.height).toBeGreaterThanOrEqual(44);
});

test('las palabras del menú se leen (al menos 10 px)', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  const tam = await page.locator('.nav__label').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(tam).toBeGreaterThanOrEqual(10);
});

for (const [url, marca] of [['/preguntas-frecuentes', '.faq__mark'], ['/no-existe', '.nf__mark']]) {
  test(`${url}: el dibujo grande de fondo no tapa la lectura del texto`, async ({ page }) => {
    await prepare(page);
    await page.goto(url);
    const op = await page.locator(marca).evaluate((el) => +getComputedStyle(el).opacity);
    expect(op).toBeLessThanOrEqual(0.45);
  });
}
