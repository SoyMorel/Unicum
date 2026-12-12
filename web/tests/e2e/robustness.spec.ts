import { test, expect } from '@playwright/test';
import { prepare } from './helpers';

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('el preloader no tapa el sitio', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#preloader')).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

// El sitio dejó de ser tienda: en ninguna página queda carrito, precios ni links a productos.
for (const path of ['/', '/destacados', '/personalizado', '/nosotros', '/preguntas-frecuentes']) {
  test(`${path} no tiene carrito, precios ni productos`, async ({ page }) => {
    await prepare(page);
    await page.goto(path);
    await expect(page.locator('[data-cart-button], [data-cart-count], #cart-drawer, .pcard')).toHaveCount(0);
    expect(await page.locator('a[href^="/p/"]').count()).toBe(0);
    const text = await page.locator('body').innerText();
    expect(text).not.toMatch(/\$\s?\d/);
    expect(text).not.toMatch(/carrito/i);
  });
}
