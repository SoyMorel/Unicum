import { test, expect } from '@playwright/test';
import { firstCard, prepare, waitHydrated } from './helpers';

test('el brillo del botón "Agregar al carrito" sigue al puntero', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'el puntero es de escritorio');
  await prepare(page);
  await page.goto('/');
  const card = firstCard(page);
  await waitHydrated(card);
  await card.hover();
  // Esperar a que la card termine de abrirse: si no, el botón todavía se está moviendo.
  await expect(card.locator('.pcard__panel')).toHaveCSS('transform', 'none');
  const btn = card.locator('.pcard__add');
  const box = (await btn.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 3 });
  const glowAt = () => btn.evaluate((el) => getComputedStyle(el, '::before').backgroundImage);
  await expect.poll(glowAt).toMatch(/at (1\d|2\d)(\.\d+)?% /);
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height / 2, { steps: 3 });
  await expect.poll(glowAt).toMatch(/at (7\d|8\d|9\d)(\.\d+)?% /);
});

test('la card no muestra el tipo de prenda ni el código', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  const head = firstCard(page).locator('.pcard__head');
  await expect(head).toContainText('Edición Scaloneta · N° 03');
  await expect(head).not.toContainText(/Remera/i);
  await expect(head).not.toContainText('SCA-');
});

test('la versión (clásica, premium, niño…) cambia el precio y los talles, y viaja en el mensaje', async ({ page }) => {
  await prepare(page);
  await page.goto('/?prenda=canguro');
  const card = page.locator('li[data-garment="canguro"]:not([hidden]) .pcard').first();
  await waitHydrated(card);
  await card.hover();
  const price = card.locator('.pcard__price');
  const size = (text: string) => card.locator('label.chip').filter({ hasText: new RegExp(`^${text}$`) });
  await expect(price).toHaveText('$30.000'); // línea clásica
  await card.locator('[data-version]').selectOption({ label: 'Premium adulto · $40.000' });
  await expect(price).toHaveText('$40.000');
  await size('8').click(); // talle especial
  await expect(price).toHaveText('$53.500');
  await card.locator('[data-version]').selectOption({ label: 'Premium niño · $32.000' });
  await expect(price).toHaveText('$32.000');
  await expect(size('XL')).toHaveCount(0);
  await expect(size('12')).toHaveCount(1);
  await card.locator('[data-version]').selectOption({ label: 'Premium adulto · $40.000' });
  await size('L').click();
  await card.getByRole('button', { name: 'Agregar al carrito' }).click();
  await page.locator('[data-cart-button]').click();
  await expect(page.locator('[data-cart-line]')).toContainText('Premium adulto');
  await page.locator('[data-cart-send]').click();
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  const text = decodeURIComponent(opened[0].split('?text=')[1]);
  expect(text).toMatch(/• Canguro premium adulto · Edición .+ N° \d+, color \w+, talle L ×1, \$40\.000/);
});
