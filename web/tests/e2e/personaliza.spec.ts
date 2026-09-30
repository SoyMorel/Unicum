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

const sentMessage = async (page: Page) => {
  await page.locator('[data-cart-button]').click();
  await page.locator('[data-cart-send]').click();
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened).toHaveLength(1);
  return decodeURIComponent(opened[0].split('?text=')[1]);
};

test('el diseño va al carrito y sale en el mensaje de WhatsApp', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Buzo').click();
  await option(b, 'L').click();
  await option(b, 'Espalda').click(); // "Frente" viene marcado
  await b.getByLabel(/Contanos tu idea/).fill('Letras doradas');
  await b.getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.locator('[data-cart-count]')).toHaveText('1');
  await page.locator('[data-cart-button]').click();
  await expect(page.locator('[data-cart-line]')).toContainText('Diseño personalizado');
  await expect(page.locator('[data-cart-line]')).toContainText('Letras doradas');
  await page.keyboard.press('Escape');
  expect(await sentMessage(page)).toBe(
    'Hola Unicum! Quiero consultar por:\nDiseños personalizados:\n• Buzo, color negro, talle L ×1, estampa: frente + espalda\n  Notas: Letras doradas\nTe paso mi diseño en PNG por acá.',
  );
});

test('un producto del Shop y un diseño viajan en el mismo mensaje', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  const card = page.locator('.pcard').first();
  await waitHydrated(card);
  await card.hover();
  await card.getByRole('button', { name: 'Agregar al carrito' }).click();
  const b = await openBuilder(page);
  await b.getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.locator('[data-cart-count]')).toHaveText('2');
  const text = await sentMessage(page);
  expect(text).toContain('• Remera · Edición Scaloneta N° 03');
  expect(text).toContain('Diseños personalizados:\n• Remera, color negro, talle M ×1, estampa: frente');
});

test('sin zona de estampa no se puede agregar', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Frente').click(); // desmarca la única zona
  await expect(b.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled();
  await expect(b.getByText('Elegí al menos una zona de estampa.')).toBeVisible();
});

test('al cambiar de prenda, color y talle pasan a uno válido', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Buzo').click();
  await option(b, 'Gris').click();
  await option(b, 'Buzo bebé').click(); // no tiene gris ni talles de adulto
  await expect(b.getByRole('radio', { name: 'Negro' })).toBeChecked();
  await expect(b.getByRole('button', { name: 'Agregar al carrito' })).toBeEnabled();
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

test.describe('auto-scroll de la historia', () => {
  test('al entrar, la historia avanza sola despacio', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 6000 }).toBeGreaterThan(80);
    // Despacio: en 3 segundos no llega ni a la mitad de la historia.
    const half = await page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).offsetHeight / 2);
    expect(await page.evaluate(() => scrollY)).toBeLessThan(half);
  });

  test('se corta apenas el usuario scrollea', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 6000 }).toBeGreaterThan(40);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(900); // que termine la inercia del scroll del usuario
    const stopped = await page.evaluate(() => scrollY);
    await page.waitForTimeout(1500);
    expect(Math.abs((await page.evaluate(() => scrollY)) - stopped)).toBeLessThan(3);
  });

  test('se corta con un toque en celular', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'solo celular');
    await prepare(page);
    await page.goto('/personalizado');
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 6000 }).toBeGreaterThan(40);
    await page.touchscreen.tap(200, 400);
    await page.waitForTimeout(300);
    const stopped = await page.evaluate(() => scrollY);
    await page.waitForTimeout(1500);
    expect(Math.abs((await page.evaluate(() => scrollY)) - stopped)).toBeLessThan(3);
  });

  test('durante el auto-scroll el video se reproduce (fluido) y se frena al tomar el control', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'se mide en escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await expect.poll(() => page.evaluate(() => !document.querySelector('video')!.paused), { timeout: 6000 }).toBe(true);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 120);
    await expect.poll(() => page.evaluate(() => document.querySelector('video')!.paused)).toBe(true);
  });

  test('no se activa con "reducir movimiento"', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepare(page);
    await page.goto('/personalizado');
    await page.waitForTimeout(3000);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
});
