import { test, expect } from '@playwright/test';
import { prepare } from './helpers';

test.describe('página 404', () => {
  test('una dirección que no existe muestra la página de error con el estilo del sitio y ofrece volver', async ({ page }) => {
    await prepare(page);
    const res = await page.goto('/esta-pagina-no-existe');
    expect(res?.status()).toBe(404);
    await expect(page).toHaveTitle(/no encontrada/i);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/no existe/i);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const main = page.locator('main');
    await expect(main.getByRole('link', { name: 'Ver nuestros trabajos' })).toHaveAttribute('href', '/');
    await expect(main.getByRole('link', { name: /Personalizá/ })).toHaveAttribute('href', '/personalizado');
    // El menú sigue estando, como en todo el sitio.
    await expect(page.getByRole('link', { name: 'Trabajos' }).first()).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test('el título está centrado en la pantalla', async ({ page }) => {
    await prepare(page);
    await page.goto('/esta-pagina-no-existe');
    await page.waitForTimeout(900);
    const mid = await page.evaluate(() => document.documentElement.clientWidth / 2);
    const centers = await page.locator('.nf__copy > :is(.story__kicker, .nf__title, .nf__text)').evaluateAll((els) => els.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0;
      return Math.round((r.left + r.right - ls) / 2);
    }));
    expect(centers).toHaveLength(3);
    for (const c of centers) expect(Math.abs(c - mid)).toBeLessThanOrEqual(3);
  });
});
