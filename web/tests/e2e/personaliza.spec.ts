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
  expect(await scriptBodies(page, '/')).not.toMatch(/ScrollTrigger|lenis-smooth|gl_PointSize/);
  const custom = await scriptBodies(page, '/personalizado');
  expect(custom).toMatch(/ScrollTrigger/);
  expect(custom).toMatch(/lenis-smooth/);
  expect(custom).toMatch(/gl_PointSize/);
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
  await option(b, 'Canguro').click();
  await b.locator('[data-version]').selectOption({ label: 'Premium adulto · desde $40.000' });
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
    'Hola Unicum! Quiero consultar por:\nDiseños personalizados:\n• Canguro premium adulto, color negro, talle L ×1, estampa: frente + espalda\n  Notas: Letras doradas\nTe paso mi diseño en PNG por acá.',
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
  expect(text).toContain('• Remera premium adulto · Edición Scaloneta N° 03');
  expect(text).toContain('Diseños personalizados:\n• Remera premium adulto, color negro, talle M ×1, estampa: frente');
});

test('sin zona de estampa no se puede agregar', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Frente').click(); // desmarca la única zona
  await expect(b.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled();
  await expect(b.getByText('Elegí al menos una zona de estampa.')).toBeVisible();
});

test('al cambiar de prenda, color y talle pasan a uno válido', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Canguro').click();
  await option(b, 'Gris').click();
  await option(b, 'Buzo cuello redondo').click(); // no tiene gris, y arranca en la versión niño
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

test('el fondo de partículas se dibuja (WebGL) y no hay video', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado');
  await expect(page.locator('[data-page-particles] canvas')).toHaveCount(1);
  await expect(page.locator('[data-story] video')).toHaveCount(0);
});

test.describe('historia paso a paso', () => {
  const chapterTop = (page: Page, i: number) => page.evaluate((n) => {
    const c = document.querySelectorAll<HTMLElement>('[data-chapter]')[n];
    return Math.round(c.getBoundingClientRect().top + scrollY);
  }, i);
  const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
  const step = (page: Page) => page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).dataset.step);

  test('un poco de ruedita pasa directo al paso siguiente y las partículas cambian', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await expect.poll(() => step(page)).toBe('0');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 60);
    const top1 = await chapterTop(page, 1);
    await expect.poll(() => y(page)).toBeGreaterThan(top1 - 4);
    await page.waitForTimeout(600);
    expect(Math.abs((await y(page)) - top1)).toBeLessThan(4);
    await expect.poll(() => step(page)).toBe('1');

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

  test('en "Y listo" las estrellas dibujan la remera con "tu idea" (sin foto encima)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await expect(page.locator('[data-story-product]')).toHaveCount(0);
    await page.mouse.move(700, 450);
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(1600); }
    await expect.poll(() => step(page)).toBe('3');
    await expect(page.locator('[data-page-particles] .particles')).toHaveAttribute('data-shape', 'tee-idea');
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

test.describe('diseño de los pasos', () => {
  test('cada paso tiene su posición, número y palabra destacada', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const chapters = page.locator('[data-chapter]');
    const positions = await chapters.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.pos));
    expect(new Set(positions).size).toBeGreaterThan(2); // no todos en el mismo lugar
    await expect(chapters.nth(1).locator('.story__num')).toHaveText('01');
    await expect(chapters.nth(1).locator('.story__accent')).toHaveText('idea');
    // La palabra destacada no rompe el título para lectores de pantalla.
    await expect(page.getByRole('heading', { name: 'Traenos tu idea', includeHidden: true })).toBeAttached();
  });

  test('el indicador de pasos muestra el actual y permite saltar a otro', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const rail = page.getByRole('navigation', { name: 'Pasos' });
    const dots = rail.getByRole('button');
    await expect(dots).toHaveCount(5);
    await expect(dots.nth(0)).toHaveAttribute('aria-current', 'step');
    await dots.nth(2).click();
    await expect.poll(() => page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).dataset.step)).toBe('2');
    await expect(dots.nth(2)).toHaveAttribute('aria-current', 'step');
    await expect(dots.nth(0)).not.toHaveAttribute('aria-current', 'step');
  });

  test('la pista para deslizar se ve al principio y se va al avanzar', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'se usa el teclado');
    await prepare(page);
    await page.goto('/personalizado');
    const hint = page.locator('[data-story-hint]');
    await expect(hint).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(hint).toHaveCSS('opacity', '0');
  });
});

test('la historia no hace la página más ancha que la pantalla', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado');
  await page.waitForTimeout(1500);
  const { vw, sw } = await page.evaluate(() => ({ vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }));
  expect(sw).toBeLessThanOrEqual(vw);
});

test.describe('de la historia al armador', () => {
  const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
  const builderTop = (page: Page) => page.evaluate(() => Math.round(document.getElementById('armador')!.getBoundingClientRect().top + scrollY));
  const step = (page: Page) => page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).dataset.step);

  test('el último gesto lleva al armador y uno para arriba vuelve a "Y listo"', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await page.mouse.move(700, 450);
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(1700); }
    const top = await builderTop(page);
    expect(Math.abs((await y(page)) - top)).toBeLessThan(4);
    await expect.poll(() => step(page)).toBe('4');
    await page.mouse.wheel(0, -60);
    await expect.poll(() => step(page)).toBe('3');
    await expect.poll(() => y(page)).toBeLessThan(top - 100);
  });

  test('en "Y listo" hay un botón que lleva al armador', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'se usa el teclado para llegar');
    await prepare(page);
    await page.goto('/personalizado');
    for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(1600); }
    const cta = page.getByRole('link', { name: /Armá tu diseño/ });
    await expect(cta).toBeVisible();
    await cta.click();
    await expect.poll(async () => Math.abs((await y(page)) - (await builderTop(page)))).toBeLessThan(4);
  });

  test('el último punto del indicador salta al armador', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    await page.getByRole('navigation', { name: 'Pasos' }).getByRole('button').last().click();
    await expect.poll(async () => Math.abs((await y(page)) - (await builderTop(page)))).toBeLessThan(4);
  });

  test('el armador comparte el fondo de partículas y el estilo de los pasos', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado#armador');
    await expect(page.locator('#armador .story__num')).toHaveText('04');
    await expect(page.locator('#armador .story__accent')).toHaveText('diseño');
    const fixed = await page.locator('[data-page-particles]').evaluate((e) => getComputedStyle(e).position);
    expect(fixed).toBe('fixed');
  });
});

test('en pantallas anchas el armador ocupa todo el ancho (el velo llega a los bordes)', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await prepare(page);
  await page.goto('/personalizado#armador');
  const box = await page.locator('#armador').boundingBox();
  expect(Math.round(box!.x)).toBe(0);
  expect(Math.round(box!.width)).toBeGreaterThanOrEqual(1900);
  // El contenido sigue centrado como antes (no se pega a los bordes).
  const head = await page.locator('#armador .custom__head').boundingBox();
  expect(head!.x).toBeGreaterThan(300);
});

test('en celular el armador usa el margen normal (no el del menú lateral de compu)', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'solo celular');
  await prepare(page);
  await page.goto('/personalizado#armador');
  const head = await page.locator('#armador .custom__head').boundingBox();
  expect(head!.x).toBeLessThan(40);
});

test.describe('simetría', () => {
  // Centro real de las letras: el espaciado deja un hueco después de la última letra, se descuenta.
  const inkCenters = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0;
    return Math.round((r.left + r.right - ls) / 2);
  }));

  test('la portada está centrada en la pantalla', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    await page.waitForTimeout(800);
    const mid = await page.evaluate(() => document.documentElement.clientWidth / 2);
    const centers = await inkCenters(page, '.story__chapter--intro .story__kicker, .story__chapter--intro .story__title, .story__chapter--intro .story__text');
    for (const c of centers) expect(Math.abs(c - mid)).toBeLessThanOrEqual(3);
  });

  test('el título del armador está centrado en la pantalla', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'en celular va alineado a la izquierda');
    await prepare(page);
    await page.goto('/personalizado#armador');
    await page.waitForTimeout(800);
    const mid = await page.evaluate(() => document.documentElement.clientWidth / 2);
    const centers = await inkCenters(page, '#armador .story__kicker, #armador .custom__title');
    for (const c of centers) expect(Math.abs(c - mid)).toBeLessThanOrEqual(3);
  });

  test('la palabra destacada usa la misma tipografía que el título', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const [accent, title] = await Promise.all([
      page.locator('.story__accent').first().evaluate((e) => getComputedStyle(e).fontFamily),
      page.locator('.story__accent').first().evaluate((e) => getComputedStyle(e.closest('h2, h1')!).fontFamily),
    ]);
    expect(accent).toBe(title);
  });
});

test.describe('carga del fondo', () => {
  test('en la primera visita el loader espera a que las partículas estén listas', async ({ page }) => {
    // Sin prepare(): es la primera visita de la sesión, así que aparece el loader.
    await page.goto('/personalizado');
    await expect(page.locator('#preloader')).toBeVisible();
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 6000 });
    // Cuando el loader se va, el fondo ya está dibujado.
    expect(await page.locator('[data-page-particles] .particles.is-ready').count()).toBe(1);
  });

  test('las partículas arrancan enseguida (sin espera artificial)', async ({ page }) => {
    await prepare(page);
    const start = Date.now();
    await page.goto('/personalizado');
    await expect(page.locator('[data-page-particles] .particles.is-ready')).toHaveCount(1, { timeout: 6000 });
    expect(Date.now() - start).toBeLessThan(2500);
  });
});

test.describe('partículas que dibujan', () => {
  const morph = (page: Page) => page.evaluate(() => (window as unknown as { __particlesMorph?: number }).__particlesMorph ?? -1);
  const shape = (page: Page) => page.locator('[data-page-particles] .particles').getAttribute('data-shape');

  test('cada paso dibuja su figura y en el armador se sueltan', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'se usa el teclado');
    await prepare(page);
    await page.goto('/personalizado');
    await expect(page.locator('[data-page-particles] .particles.is-ready')).toHaveCount(1, { timeout: 6000 });
    expect(await morph(page)).toBeLessThan(0.05);
    for (const name of ['idea', 'tee', 'tee-idea']) {
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(1300);
      expect(await shape(page)).toBe(name);
      await expect.poll(() => morph(page), { timeout: 6000 }).toBeGreaterThan(0.95);
    }
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => shape(page)).toBe('');
    await expect.poll(() => morph(page), { timeout: 6000 }).toBeLessThan(0.05);
  });
});

test.describe('fondo robusto', () => {
  test('si el navegador pierde el 3D, las partículas se vuelven a armar solas', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const particles = page.locator('[data-page-particles] .particles');
    await expect(particles).toHaveAttribute('data-gl', 'ok', { timeout: 6000 });
    // Simula lo que hace Chrome cuando se queda sin contextos 3D: lo pierde y después lo devuelve.
    await page.evaluate(() => {
      const gl = document.querySelector<HTMLCanvasElement>('[data-page-particles] canvas')!.getContext('webgl2') as WebGL2RenderingContext;
      const ext = gl.getExtension('WEBGL_lose_context')!;
      (window as unknown as { __ext: WEBGL_lose_context }).__ext = ext;
      ext.loseContext();
    });
    await expect(particles).toHaveAttribute('data-gl', 'lost');
    await page.evaluate(() => (window as unknown as { __ext: WEBGL_lose_context }).__ext.restoreContext());
    await expect(particles).toHaveAttribute('data-gl', 'ok', { timeout: 6000 });
    await expect(page.locator('[data-page-particles] canvas')).toHaveCount(1);
  });
});
