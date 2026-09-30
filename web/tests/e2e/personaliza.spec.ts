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

test.describe('historia paso a paso', () => {
  const chapterTop = (page: Page, i: number) => page.evaluate((n) => {
    const c = document.querySelectorAll<HTMLElement>('[data-chapter]')[n];
    return Math.round(c.getBoundingClientRect().top + scrollY);
  }, i);
  const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
  const videoTime = (page: Page) => page.evaluate(() => document.querySelector('video')!.currentTime);

  test('un poco de ruedita pasa directo al paso siguiente y el video se reproduce hasta ahí', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await page.waitForFunction(() => (document.querySelector('video')?.readyState ?? 0) >= 1);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 60);
    const top1 = await chapterTop(page, 1);
    await expect.poll(() => y(page)).toBeGreaterThan(top1 - 4);
    await page.waitForTimeout(600);
    expect(Math.abs((await y(page)) - top1)).toBeLessThan(4);
    await expect.poll(() => videoTime(page), { timeout: 6000 }).toBeGreaterThan(2);
    await expect.poll(() => page.evaluate(() => document.querySelector('video')!.paused), { timeout: 6000 }).toBe(true);

    await page.waitForTimeout(400);
    await page.mouse.wheel(0, 60);
    const top2 = await chapterTop(page, 2);
    await expect.poll(() => y(page)).toBeGreaterThan(top2 - 4);

    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, -60);
    await expect.poll(() => y(page)).toBeLessThan(top2 - 100);
    await page.waitForTimeout(1500);
    expect(Math.abs((await y(page)) - top1)).toBeLessThan(4);
  });

  test('con las flechas del teclado también se pasa de paso', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'teclado de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await page.waitForTimeout(500);
    await page.keyboard.press('ArrowDown');
    const top1 = await chapterTop(page, 1);
    await expect.poll(() => y(page)).toBeGreaterThan(top1 - 4);
  });

  test('en celular, deslizar un poco pasa al paso siguiente', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'solo celular');
    await prepare(page);
    await page.goto('/personalizado');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const touch = (yy: number) => new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: yy });
      window.dispatchEvent(new TouchEvent('touchstart', { touches: [touch(600)], cancelable: true, bubbles: true }));
      window.dispatchEvent(new TouchEvent('touchmove', { touches: [touch(560)], cancelable: true, bubbles: true }));
      window.dispatchEvent(new TouchEvent('touchend', { touches: [], cancelable: true, bubbles: true }));
    });
    const top1 = await chapterTop(page, 1);
    await expect.poll(() => y(page)).toBeGreaterThan(top1 - 4);
  });

  test('después de "Y listo", el siguiente gesto sale de la historia hacia el armador', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await page.mouse.move(700, 450);
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(1600); }
    const top3 = await chapterTop(page, 3);
    expect(Math.abs((await y(page)) - top3)).toBeLessThan(4);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => y(page)).toBeGreaterThan(top3 + 100);
  });

  test('con "reducir movimiento" se scrollea normal, sin saltos de paso', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepare(page);
    await page.goto('/personalizado');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 60);
    await page.waitForTimeout(1200);
    expect(await y(page)).toBeLessThan(200);
  });
});

test('el navegador usa la versión liviana (AV1) del video que le corresponde', async ({ page }, info) => {
  await prepare(page);
  await page.goto('/personalizado');
  await page.waitForFunction(() => (document.querySelector('video')?.readyState ?? 0) >= 1);
  const src = await page.evaluate(() => document.querySelector('video')!.currentSrc);
  expect(src).toContain(info.project.name === 'mobile' ? '-mobile.av1.mp4' : '-desktop.av1.mp4');
  // Y queda la versión común (H.264) para los navegadores sin AV1.
  const fallbacks = await page.locator('video source[type="video/mp4"]').evaluateAll((els) => els.map((e) => e.getAttribute('src')));
  expect(fallbacks.some((s) => s?.endsWith('-desktop.mp4'))).toBe(true);
  expect(fallbacks.some((s) => s?.endsWith('-mobile.mp4'))).toBe(true);
});
