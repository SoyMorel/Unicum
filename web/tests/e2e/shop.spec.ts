import { test, expect } from '@playwright/test';
import { firstCard, prepare } from './helpers';

test.beforeEach(async ({ page }) => { await prepare(page); });

test('muestra una sección por edición', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-edition]')).toHaveCount(5);
  await expect(page.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed', 'true');
});

test('filtrar por canguros deja solo canguros y actualiza la URL', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-filter="canguro"]').click();
  await expect(page).toHaveURL(/\?prenda=canguro$/);
  const garments = await page.locator('li[data-garment]:not([hidden])').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.garment));
  expect(garments.length).toBeGreaterThan(0);
  expect(new Set(garments)).toEqual(new Set(['canguro']));
  await page.locator('[data-filter="all"]').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('li[data-garment][hidden]')).toHaveCount(0);
});

test('un filtro inválido en la URL muestra todo', async ({ page }) => {
  await page.goto('/?prenda=xyz');
  await expect(page.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('li[data-garment][hidden]')).toHaveCount(0);
  await expect(page.locator('[data-edition][hidden]')).toHaveCount(0);
});

test('en celular la card está siempre abierta', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'solo celular');
  await page.goto('/');
  const card = firstCard(page);
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('.pcard__panel')).toHaveCSS('transform', 'none');
  await expect(card.locator('.pcard__body')).toHaveCSS('opacity', '1');
  await expect(card.getByRole('button', { name: 'Agregar al carrito' })).toBeVisible();
});

test('en escritorio la card se abre con hover', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'solo escritorio');
  await page.goto('/');
  const card = firstCard(page);
  const panel = card.locator('.pcard__panel');
  await expect(panel).not.toHaveCSS('transform', 'none');
  await card.hover();
  await expect(panel).toHaveCSS('transform', 'none');
});
