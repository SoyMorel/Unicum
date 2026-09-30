import { test, expect } from '@playwright/test';
import { firstCard, prepare, waitHydrated } from './helpers';

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('el preloader no tapa el sitio', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#preloader')).toBeHidden();
    await expect(page.locator('.edition__title').first()).toBeVisible();
  });
});

test('después de arrastrar un carrusel, el siguiente clic funciona', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'el arrastre con mouse es de escritorio');
  await prepare(page);
  await page.goto('/');
  const card = firstCard(page);
  await waitHydrated(card);

  // Arrastre que termina fuera del carrusel (el mouse se suelta sobre el título de la edición).
  const img = card.locator('.pcard__media');
  const box = (await img.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 60, box.y + 20, { steps: 5 });
  const title = (await page.locator('.edition__title').first().boundingBox())!;
  await page.mouse.move(title.x + 20, title.y + 10, { steps: 5 });
  await page.mouse.up();

  await card.hover();
  await card.getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.locator('[data-cart-count]')).toHaveText('1');
});
