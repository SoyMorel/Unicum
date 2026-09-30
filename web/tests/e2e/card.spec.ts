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
