import { test, expect } from '@playwright/test';
import { prepare, waitHydrated } from './helpers';

test('el link "Ver foto" abre la página del producto con su foto y se puede agregar', async ({ page }) => {
  await prepare(page);
  await page.goto('/p/scaloneta-05');
  const card = page.locator('.pcard[data-product-id="scaloneta-05"]');
  await expect(card.locator('img')).toBeVisible();
  await waitHydrated(card);
  await card.getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.locator('[data-cart-count]')).toHaveText('1');
  await expect(page.getByRole('link', { name: /Ver toda la edición/ })).toHaveAttribute('href', '/#edicion-scaloneta');
});

test('el cliente no ve el código del producto', async ({ page }) => {
  await prepare(page);
  await page.goto('/p/scaloneta-05');
  await expect(page).not.toHaveTitle(/SCA-05/);
  await expect(page.locator('body')).not.toContainText('SCA-05');
});

test('las portadas ocultas no tienen página', async ({ page }) => {
  const res = await page.goto('/p/scaloneta-01');
  expect(res?.status()).toBe(404);
});
