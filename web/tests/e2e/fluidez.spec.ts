import { test, expect, type Page, type BrowserContext } from '@playwright/test';

// Bitácora 46: reglas de oro (rendimiento). Lighthouse daba 90+ pero en Opera GX el sitio iba trabado: las partículas
// se redibujaban sin parar aunque no se vieran, el fondo de manchas se movía todo el tiempo y la página trabajaba
// debajo de la pantalla de carga. Estas pruebas miden la fluidez de verdad (cuadros por segundo) con el procesador
// frenado 6 veces, como en una compu modesta, para que no vuelva a pasar.
// Corre en su propio proyecto ("fluidez", en compu), al final y de a una prueba por vez (ver playwright.config.ts).

const LENTA = 6;

async function abrir(ctx: BrowserContext, url: string, { carga = false } = {}) {
  await ctx.addInitScript((carga) => {
    try {
      localStorage.setItem('unicum:cookies', 'no');
      // Se mide lo que vería una persona con esta compu (si es lenta o sin placa de video, la versión liviana se activa
      // sola: es parte de lo que se prueba).
      if (!carga) sessionStorage.setItem('unicum:sin-carga', '1');
    } catch { /* */ }
  }, carga);
  const page = await ctx.newPage();
  await page.route(/googletagmanager\.com|google-analytics\.com/, (r) => r.abort());
  await page.goto(url);
  return page;
}

async function frenar(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: LENTA });
}

// Cuadros por segundo durante ms milisegundos.
const fps = (page: Page, ms: number) => page.evaluate((ms) => new Promise<number>((res) => {
  let n = 0; const t0 = performance.now();
  const tick = (t: number) => { n++; if (t - t0 < ms) requestAnimationFrame(tick); else res(n / ((t - t0) / 1000)); };
  requestAnimationFrame(tick);
}), ms);

for (const url of ['/', '/personalizado']) {
  test(`${url}: quieta va fluida (con la compu frenada)`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await abrir(ctx, url);
    await page.mouse.move(600, 400);
    await page.waitForTimeout(2500);
    await frenar(page);
    await page.waitForTimeout(300);
    expect(await fps(page, 2000)).toBeGreaterThanOrEqual(45);
    await ctx.close();
  });
}

test('Trabajos: bajando va fluida (con la compu frenada)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await abrir(ctx, '/');
  await page.mouse.move(600, 400);
  await page.waitForTimeout(2500);
  await frenar(page);
  const medida = fps(page, 3000);
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(250); }
  expect(await medida).toBeGreaterThanOrEqual(30);
  await ctx.close();
});

test('la pantalla de carga va fluida mientras anima (con la compu frenada)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => {
    const f: number[] = []; let last = performance.now(); let go = false;
    const tick = (t: number) => {
      const pl = document.getElementById('preloader'); const g = !!pl?.classList.contains('is-go');
      if (g && go) f.push(t - last); go = g; last = t;
      if (!pl?.classList.contains('is-hidden')) requestAnimationFrame(tick); else (window as unknown as { __f: number[] }).__f = f;
    };
    requestAnimationFrame(tick);
  });
  const page = await ctx.newPage();
  await frenar(page);
  await page.route(/googletagmanager\.com|google-analytics\.com/, (r) => r.abort());
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __f?: number[] }).__f, null, { timeout: 10000 });
  const f = await page.evaluate(() => (window as unknown as { __f: number[] }).__f);
  const total = f.reduce((a, b) => a + b, 0);
  expect(f.length / (total / 1000)).toBeGreaterThanOrEqual(24);
  await ctx.close();
});

test.describe('lo que se ahorra', () => {
  test('el fondo de manchas de color está quieto', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await abrir(ctx, '/preguntas-frecuentes');
    const animadas = await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect)?.target?.closest?.('.bg')).length);
    expect(animadas).toBe(0);
    await ctx.close();
  });

  test('las fotos que flotan en la apertura se quedan quietas cuando no se ven', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await abrir(ctx, '/');
    // Con la página ya armada (el fijado de la apertura cambia dónde queda la galería).
    await page.waitForFunction(() => performance.getEntriesByName('unicum:trabajos-listo').length > 0);
    await page.mouse.move(600, 400);
    await page.evaluate(() => window.scrollTo(0, document.querySelector<HTMLElement>('[data-galeria]')!.getBoundingClientRect().top + scrollY));
    await page.waitForTimeout(800);
    const corriendo = await page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'ap-float' && a.playState === 'running').length);
    expect(corriendo).toBe(0);
    await ctx.close();
  });

  test('el cielo de partículas se dibuja con 1 punto de pantalla por punto (no 2) y espera a la pantalla de carga', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    // Versión completa (esta compu de pruebas no tiene placa de video y si no se activaría la liviana, sin cielo).
    await ctx.addInitScript(() => { try { sessionStorage.setItem('unicum:liviano', 'no'); } catch { /* */ } });
    const page = await abrir(ctx, '/', { carga: true });
    await page.mouse.move(600, 400);
    await page.mouse.move(650, 420);
    await page.waitForTimeout(600);
    // Con la pantalla de carga a la vista, el cielo todavía no se armó.
    await expect(page.locator('#preloader')).toBeVisible();
    expect(await page.locator('[data-cielo] canvas').count()).toBe(0);
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 5000 });
    await page.mouse.move(600, 400);
    const lienzo = page.locator('[data-cielo] canvas');
    await expect(lienzo).toHaveCount(1, { timeout: 5000 });
    expect(await lienzo.evaluate((c) => (c as HTMLCanvasElement).width)).toBeLessThanOrEqual(1280);
    await ctx.close();
  });
});

test('sin placa de video (como con la aceleración por hardware apagada), Trabajos va sin cielo de partículas', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await abrir(ctx, '/');
  // La compu de pruebas dibuja el 3D sin placa de video: el sitio se da cuenta solo.
  await expect(page.locator('html')).toHaveClass(/modo-liviano/, { timeout: 5000 });
  await page.mouse.move(600, 400);
  await page.waitForTimeout(1500);
  expect(await page.locator('[data-cielo] canvas').count()).toBe(0);
  await ctx.close();
});

test('en una compu lenta se activa sola la versión liviana (y se recuerda en la visita)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await ctx.addInitScript(() => { try { localStorage.setItem('unicum:cookies', 'no'); sessionStorage.setItem('unicum:sin-carga', '1'); } catch { /* */ } });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 20 });
  await page.goto('/preguntas-frecuentes');
  await expect(page.locator('html')).toHaveClass(/modo-liviano/, { timeout: 15000 });
  expect(await page.evaluate(() => sessionStorage.getItem('unicum:liviano'))).toBe('si');
  await ctx.close();
});

// Celular (bitácora 47): bajando con el dedo, con el procesador 6 veces más lento (un celular de gama media o baja).
test.describe('celular', () => {
  const pixel7 = {
    viewport: { width: 412, height: 839 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
  };
  // Bitácora 64: los celulares débiles también van en versión liviana (antes, en celular nunca se activaba).
  test('un celular con poca memoria arranca en versión liviana: rubros con fotos y sin cielo de partículas', async ({ browser }) => {
    const ctx = await browser.newContext(pixel7);
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
    const page = await abrir(ctx, '/');
    await expect(page.locator('html')).toHaveClass(/modo-liviano/);
    await expect(page.locator('.rb').first()).not.toHaveClass(/is-dots/);
    await page.touchscreen.tap(200, 700);
    await page.waitForTimeout(1500);
    expect(await page.locator('[data-cielo] canvas').count()).toBe(0);
    await ctx.close();
  });

  test('un celular lento pasa solo a la versión liviana (y se recuerda en la visita)', async ({ browser }) => {
    const ctx = await browser.newContext(pixel7);
    const page = await ctx.newPage();
    await ctx.addInitScript(() => { try { localStorage.setItem('unicum:cookies', 'no'); sessionStorage.setItem('unicum:sin-carga', '1'); } catch { /* */ } });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 20 });
    await page.goto('/preguntas-frecuentes');
    await expect(page.locator('html')).toHaveClass(/modo-liviano/, { timeout: 15000 });
    expect(await page.evaluate(() => sessionStorage.getItem('unicum:liviano'))).toBe('si');
    await ctx.close();
  });

  test('un celular común (con memoria y fluido) no pasa a la versión liviana', async ({ browser }) => {
    const ctx = await browser.newContext(pixel7);
    await ctx.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }));
    const page = await abrir(ctx, '/preguntas-frecuentes');
    await page.waitForTimeout(4000);
    await expect(page.locator('html')).not.toHaveClass(/modo-liviano/);
    await ctx.close();
  });

  for (const url of ['/', '/destacados', '/personalizado', '/nosotros', '/preguntas-frecuentes']) {
    test(`${url}: bajando con el dedo va fluida`, async ({ browser }) => {
      const ctx = await browser.newContext(pixel7);
      const page = await abrir(ctx, url);
      await page.touchscreen.tap(200, 700);
      await page.waitForTimeout(2500);
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: LENTA });
      const medida = fps(page, 3000);
      for (let i = 0; i < 6; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 650 }] });
        for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 650 - k * 50 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await page.waitForTimeout(350);
      }
      expect(await medida).toBeGreaterThanOrEqual(40);
      await ctx.close();
    });
  }

  test('Nosotros: las luces de la ciudad se acercan sin una variable que obligue a recalcular todo', async ({ browser }) => {
    const ctx = await browser.newContext(pixel7);
    const page = await abrir(ctx, '/nosotros');
    await page.touchscreen.tap(200, 700);
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, document.querySelector<HTMLElement>('[data-story-about]')!.offsetTop + 900));
    await page.waitForTimeout(1500);
    const luces = page.locator('[data-lights]');
    expect(await luces.evaluate((el) => el.style.getPropertyValue('--approach'))).toBe('');
    // Las luces sí se acercaron. Bitácora 51: van en 3 capas según su distancia (cerca, medio, lejos) y se mueve cada
    // capa entera (3 movimientos por cuadro en vez de 13); las luces de adentro no se tocan.
    await expect(page.locator('.lights__capa')).toHaveCount(3);
    const capas = await page.locator('.lights__capa').evaluateAll((cs) => cs.map((c) => (c as HTMLElement).style.transform));
    for (const t of capas) expect(t).toContain('scale');
    expect(await page.locator('.lights__dot').evaluateAll((ds) => ds.filter((d) => (d as HTMLElement).style.transform).length)).toBe(0);
    await ctx.close();
  });
});

// Bitácora 51: Trabajos, primero se pinta y después se arman las animaciones. Antes el motor de animaciones (GSAP,
// scroll suave) se ejecutaba antes del primer dibujo y Lighthouse en celular contaba ese trabajo: el título "tardaba"
// 3,3 s (en la realidad, 0,8 s) y la velocidad quedaba en 86-91.
test('Trabajos: la página se pinta antes de armar las animaciones', async ({ browser }) => {
  // Tres veces, con la compu a velocidad normal (es cuando el motor alcanzaba a cargarse antes del primer dibujo).
  for (let vez = 0; vez < 3; vez++) {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 839 }, isMobile: true, hasTouch: true });
    const page = await abrir(ctx, '/');
    await page.waitForFunction(() => performance.getEntriesByName('unicum:animaciones').length > 0, null, { timeout: 8000 });
    const [pintura, animaciones] = await page.evaluate(() => [
      performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
      performance.getEntriesByName('unicum:animaciones')[0].startTime,
    ]);
    expect(pintura).toBeGreaterThan(0);
    expect(animaciones, `vez ${vez + 1}`).toBeGreaterThan(pintura);
    await ctx.close();
  }
});
