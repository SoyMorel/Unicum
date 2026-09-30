import { test, expect, type Page } from '@playwright/test';
import { prepare, waitHydrated } from './helpers';

test('la historia muestra el título y los 3 pasos', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado');
  await expect(page.locator('[data-chapter]')).toHaveCount(4);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Personalizá');
  for (const t of ['Traenos tu idea', 'Elegí tu prenda', 'Y listo']) {
    // Los que todavía no entraron en pantalla están ocultos por la animación: se buscan igual.
    await expect(page.getByRole('heading', { name: t, includeHidden: true })).toBeAttached();
  }
});

test('con "reducir movimiento" los pasos se ven fijos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prepare(page);
  await page.goto('/personalizado');
  const step = page.getByRole('heading', { name: 'Traenos tu idea' });
  await step.scrollIntoViewIfNeeded();
  await expect(step).toBeVisible();
  await expect(step).toHaveCSS('opacity', '1');
});

async function scriptBodies(page: Page, path: string) {
  const bodies: Promise<string>[] = [];
  const onResponse = (r: import('@playwright/test').Response) => {
    if (r.request().resourceType() === 'script') bodies.push(r.text().catch(() => ''));
  };
  page.on('response', onResponse);
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  page.off('response', onResponse);
  return (await Promise.all(bodies)).join('\n');
}

test('el Shop no carga GSAP ni Lenis; Personalizá sí', async ({ page }) => {
  await prepare(page);
  expect(await scriptBodies(page, '/')).not.toMatch(/ScrollTrigger|lenis-smooth/);
  const custom = await scriptBodies(page, '/personalizado');
  expect(custom).toMatch(/ScrollTrigger/);
  expect(custom).toMatch(/lenis-smooth/);
});

async function openBuilder(page: Page) {
  await prepare(page);
  await page.goto('/personalizado#armador');
  const b = page.locator('[data-builder]');
  await b.scrollIntoViewIfNeeded();
  await waitHydrated(b);
  return b;
}

const option = (b: import('@playwright/test').Locator, text: string) =>
  b.locator('label').filter({ hasText: new RegExp(`^${text}$`) });

test('"Quiero mi diseño" arma el mensaje con todo lo elegido', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Buzo').click();
  await option(b, 'L').click();
  await option(b, 'Espalda').click(); // "Frente" viene marcado
  await b.getByLabel(/Contanos tu idea/).fill('Letras doradas');
  await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened).toHaveLength(1);
  expect(decodeURIComponent(opened[0].split('?text=')[1])).toBe(
    'Hola Unicum! Quiero mi diseño personalizado:\nBuzo, color negro, talle L, estampa: frente + espalda.\nNotas: Letras doradas\nTe paso mi diseño en PNG por acá.',
  );
});

test('sin zona de estampa no se puede pedir', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Frente').click(); // desmarca la única zona
  await expect(b.getByRole('button', { name: 'Quiero mi diseño' })).toBeDisabled();
  await expect(b.getByText('Elegí al menos una zona de estampa.')).toBeVisible();
});

test('al cambiar de prenda, color y talle pasan a uno válido', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Buzo').click();
  await option(b, 'Gris').click();
  await option(b, 'Buzo bebé').click(); // no tiene gris ni talles de adulto
  await expect(b.getByRole('radio', { name: 'Negro' })).toBeChecked();
  await expect(b.getByRole('button', { name: 'Quiero mi diseño' })).toBeEnabled();
});

test('con el carrito abierto, la página de atrás no scrollea', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'la ruedita del mouse es de escritorio');
  await prepare(page);
  await page.goto('/personalizado');
  await page.waitForTimeout(800);
  await page.locator('[data-cart-button]').click();
  await expect(page.locator('#cart-drawer')).toBeInViewport();
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(200, 400); // sobre el fondo oscuro, fuera del panel
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test('si el script de animación no carga, los textos igual se ven', async ({ page }) => {
  await page.route(/ScrollStory.*\.js$/, (route) => route.abort());
  await prepare(page);
  await page.goto('/personalizado');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
  const step = page.getByRole('heading', { name: 'Traenos tu idea' });
  await step.scrollIntoViewIfNeeded();
  await expect(step).toHaveCSS('opacity', '1');
});

test('el video avanza con el scroll', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'se mide en escritorio');
  await prepare(page);
  await page.goto('/personalizado');
  await page.waitForFunction(() => (document.querySelector('video')?.readyState ?? 0) >= 1);
  await page.mouse.wheel(0, 1400);
  await expect.poll(() => page.evaluate(() => document.querySelector('video')!.currentTime)).toBeGreaterThan(1);
});
