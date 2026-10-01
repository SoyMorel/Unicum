import { test, expect, type Page } from '@playwright/test';
import { firstCard, prepare, waitHydrated } from './helpers';

async function addFirst(page: Page) {
  const card = firstCard(page);
  await waitHydrated(card);
  await card.hover();
  await card.getByRole('button', { name: 'Agregar al carrito' }).click();
  return { code: (await card.getAttribute('data-code'))!, id: (await card.getAttribute('data-product-id'))! };
}

test('agregar, persistir entre páginas y armar el mensaje de WhatsApp', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  const { code, id } = await addFirst(page);
  await expect(page.locator('[data-cart-count]')).toHaveText('1');
  await expect(page.locator('.cart-toast')).toContainText('Agregado: ');

  await page.goto('/nosotros');
  await expect(page.locator('[data-cart-count]')).toHaveText('1');
  await page.locator('[data-cart-button]').click();
  await expect(page.locator('#cart-drawer')).toBeVisible();
  await expect(page.locator('[data-cart-line]')).toHaveCount(1);
  await expect(page.locator('[data-cart-line]')).toContainText('N° ');
  await expect(page.locator('[data-cart-line]')).not.toContainText(code);

  await page.locator('[data-cart-send]').click();
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened).toHaveLength(1);
  expect(opened[0].startsWith('https://wa.me/5491131514981?text=')).toBe(true);
  const text = decodeURIComponent(opened[0].split('?text=')[1]);
  expect(text).toContain('Hola Unicum! Quiero consultar por:');
  expect(text).not.toContain(code);
  expect(text).toContain(`Ver foto: ${new URL(page.url()).origin}/p/${id}`);
});

test('agregar dos veces el mismo ítem suma cantidad', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await addFirst(page);
  await firstCard(page).getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.locator('[data-cart-count]')).toHaveText('2');
  await page.locator('[data-cart-button]').click();
  await expect(page.locator('[data-cart-line]')).toHaveCount(1);
});

test('cambiar cantidad, quitar y cerrar con Escape', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await addFirst(page);
  await page.locator('[data-cart-button]').click();
  const line = page.locator('[data-cart-line]');
  await line.getByRole('button', { name: 'Sumar uno' }).click();
  await expect(page.locator('[data-cart-count]')).toHaveText('2');
  await line.getByRole('button', { name: /^Quitar/ }).click();
  await expect(line).toHaveCount(0);
  await expect(page.locator('[data-cart-send]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#cart-drawer')).not.toBeInViewport();
});

test('productos que ya no existen se descartan', async ({ page }) => {
  await prepare(page, JSON.stringify([{ productId: 'no-existe', color: 'negro', size: 'M', qty: 3 }]));
  await page.goto('/');
  await expect(page.locator('[data-cart-button]')).toBeVisible();
  await expect(page.locator('[data-cart-count]')).toHaveCount(0);
});

test('un carrito guardado dañado no rompe la página', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await prepare(page, '{roto');
  await page.goto('/');
  await expect(page.locator('[data-cart-button]')).toBeVisible();
  await expect(page.locator('[data-cart-count]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('con el carrito vacío, fuera del Shop hay un botón que lleva al Shop', async ({ page }) => {
  await prepare(page);
  for (const path of ['/personalizado', '/preguntas-frecuentes', '/nosotros']) {
    await page.goto(path);
    await page.locator('[data-cart-button]').click();
    await expect(page.locator('#cart-drawer')).toBeVisible();
    await expect(page.locator('#cart-drawer').getByRole('link', { name: 'Ir al Shop' })).toBeVisible();
  }
  await page.locator('#cart-drawer').getByRole('link', { name: 'Ir al Shop' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('.cart-layer')).not.toHaveClass(/is-open/);
  // En el Shop no hace falta: ya estás ahí.
  await page.locator('[data-cart-button]').click();
  await expect(page.locator('#cart-drawer')).toBeVisible();
  await expect(page.locator('#cart-drawer').getByRole('link', { name: 'Ir al Shop' })).toHaveCount(0);
});
