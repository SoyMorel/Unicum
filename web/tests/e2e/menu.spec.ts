import { test, expect } from '@playwright/test';
import { prepare } from './helpers';

// Pedido del dueño (bitácora 39): el menú de íconos lleva palabras en español, siempre a la vista (sin pasar el
// mouse), y ya no hay un ícono con "ABOUT US" en inglés.
const PALABRAS = ['Trabajos', 'Destacados', 'Personalizá', 'Nosotros', 'Preguntas'];

test('cada ícono del menú tiene su palabra a la vista, sin pasar el mouse', async ({ page }) => {
  await prepare(page);
  await page.goto('/nosotros');
  await page.mouse.move(700, 500); // lejos del menú
  const links = page.locator('nav.nav a.nav__link');
  await expect(links).toHaveCount(PALABRAS.length);
  for (const [i, palabra] of PALABRAS.entries()) {
    const label = links.nth(i).locator('.nav__label');
    await expect(label).toHaveText(palabra);
    await expect(label).toBeVisible();
    // Entera, sin cortarse.
    expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().width > 20)).toBe(true);
  }
});

test('el menú no tiene nada en inglés', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  const nav = page.locator('nav.nav');
  await expect(nav).not.toContainText(/about/i);
  expect(await nav.locator('img').evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).currentSrc || (i as HTMLImageElement).src).filter((s) => /Historia/i.test(s)))).toEqual([]);
});

test('en celular, el menú entra en el ancho y cada botón se toca fácil', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo celular');
  await prepare(page);
  await page.goto('/personalizado');
  const boxes = await page.locator('nav.nav a.nav__link').evaluateAll((as) => as.map((a) => a.getBoundingClientRect().toJSON()));
  const ancho = await page.evaluate(() => innerWidth);
  for (const b of boxes) {
    expect(b.left).toBeGreaterThanOrEqual(0);
    expect(b.right).toBeLessThanOrEqual(ancho);
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.width).toBeGreaterThanOrEqual(44);
  }
  const alto = await page.locator('nav.nav').evaluate((n) => n.getBoundingClientRect().height);
  expect(alto).toBeLessThanOrEqual(72); // no tapa más que antes
});
