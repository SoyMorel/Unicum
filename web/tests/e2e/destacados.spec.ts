import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { prepare } from './helpers';

// Página Destacados (/destacados): un trabajo por pantalla, aparte de Trabajos (pedido del dueño, 2026-12-12).
type Destacado = { nombre: string; cliente?: string; queHicimos: string; orden: number; media: { alt: string }[] };
const json = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const dir = '../../src/content/trabajos/destacados/';
const destacados = readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith('.json'))
  .map((f) => json<Destacado>(`${dir}${f}`)).sort((a, b) => a.orden - b.orden);
const hola = json<{ whatsappGreeting: string }>('../../src/data/site.json').whatsappGreeting;
const textoDe = (href: string | null) => decodeURIComponent(new URL(href!).searchParams.get('text')!);

test.describe('Destacados', () => {
  test.beforeEach(async ({ page }) => { await prepare(page); });

  test('un trabajo por bloque, en orden, con para quién, qué hicimos y "Quiero algo así"', async ({ page }) => {
    await page.goto('/destacados');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const bloques = page.locator('[data-destacado]');
    await expect(bloques).toHaveCount(destacados.length);
    for (const [i, d] of destacados.entries()) {
      const b = bloques.nth(i);
      await expect(b.getByRole('heading', { level: 2 })).toHaveText(d.nombre);
      if (d.cliente) await expect(b).toContainText(d.cliente);
      await expect(b).toContainText(d.queHicimos);
      const cta = b.getByRole('link', { name: /Quiero algo así/ });
      expect(textoDe(await cta.getAttribute('href'))).toBe(`${hola} Vi el trabajo «${d.nombre}» y quiero algo así`);
      await expect(cta).toHaveAttribute('target', '_blank');
      await expect(cta).toHaveAttribute('rel', 'noopener noreferrer');
      for (const m of d.media) await expect(b.locator(`img[alt="${m.alt}"]`)).toHaveCount(1);
    }
  });

  test('se llega desde el menú y desde Trabajos', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main a[href="/destacados"]')).toHaveCount(1);
    await page.goto('/destacados');
    await expect(page.getByRole('navigation', { name: 'Principal' }).locator('a[href="/destacados"]')).toHaveAttribute('aria-current', 'page');
  });

  test('sin scroll hacia el costado', async ({ page }) => {
    await page.goto('/destacados');
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test.describe('sin JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('se leen todos los trabajos y sus botones', async ({ page }) => {
      await page.goto('/destacados');
      for (const d of destacados) await expect(page.getByRole('heading', { name: d.nombre, exact: true })).toBeVisible();
      await expect(page.locator('[data-destacado] a[href^="https://wa.me/"]')).toHaveCount(destacados.length);
    });
  });
});

// Pedido del dueño (bitácora 45): el recuadro "Tu trabajo acá" del final reacciona al pasar el mouse, como el resto de
// la página, y al tocarlo lleva al armador de Personalizá.
test.describe('el lugar vacío "Tu trabajo acá"', () => {
  test.beforeEach(async ({ page }) => { await prepare(page); });

  test('es un link al armador, con un nombre que se entiende', async ({ page }) => {
    await page.goto('/destacados');
    const hueco = page.locator('[data-destacados-cierre]').getByRole('link', { name: /armá tu prenda/i });
    await expect(hueco).toHaveAttribute('href', '/personalizado#armador');
    await hueco.scrollIntoViewIfNeeded();
    await hueco.click();
    await expect(page).toHaveURL(/\/personalizado#armador$/);
    await expect(page.locator('#armador')).toBeInViewport({ timeout: 6000 });
  });

  test('al pasar el mouse se enciende (borde lleno, más brillo y el + gira)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'el mouse es de compu');
    await page.goto('/destacados');
    const hueco = page.locator('.dc__frame');
    await hueco.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const antes = await hueco.evaluate((el) => getComputedStyle(el).borderTopStyle);
    expect(antes).toBe('dashed');
    await hueco.hover();
    await expect.poll(() => hueco.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('solid');
    await expect.poll(() => hueco.locator('.dc__plus').evaluate((el) => getComputedStyle(el).transform)).not.toBe('none');
    await expect(hueco).toHaveCSS('cursor', 'pointer');
  });

  test('con el teclado también se llega y se ve dónde está', async ({ page, isMobile }) => {
    test.skip(isMobile, 'el teclado es de compu');
    await page.goto('/destacados');
    const hueco = page.locator('.dc__frame');
    await hueco.focus();
    await expect(hueco).toBeFocused();
    expect(await hueco.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
  });
});
