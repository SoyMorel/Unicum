import { test, expect } from '@playwright/test';

// Bitácora 43: pantalla de carga nueva (pedido del dueño, con el video de referencia). Manchas de pintura estilo grafiti
// hechas con partículas, la U con el infinito que se dibuja sola (plateada, sólida), "UNICUM" que aparece debajo y un
// destello. Unos 2 s, nunca más de 3.
// Bitácora 49: aparece en cada carga (también al recargar o al llegar desde otra página): la primera vez de la visita
// la versión completa y después la corta (la U, el infinito y la rasqueta). En Trabajos, Personalizá y Nosotros (las que
// más tardan); Preguntas (la más rápida) y Destacados (bajaba la velocidad en celular) no la tienen.
const abrir = async (page: import('@playwright/test').Page, url: string) => {
  await page.addInitScript(() => { try { localStorage.setItem('unicum:cookies', 'no'); sessionStorage.setItem('unicum:liviano', 'no'); } catch { /* */ } });
  await page.goto(url);
};

test.describe('pantalla de carga', () => {
  test.beforeEach(({ isMobile }) => { test.skip(isMobile, 'en celular no se muestra'); });

  for (const url of ['/', '/personalizado', '/nosotros']) {
    test(`${url}: aparece la primera vez con el logo y se va sola en 3 s o menos`, async ({ page }) => {
      const t0 = Date.now();
      await abrir(page, url);
      const pl = page.locator('#preloader');
      await expect(pl).toBeVisible();
      await expect(pl.locator('[data-pl-u] path.pl__trazo').first()).toBeAttached();
      await expect(pl.locator('[data-pl-palabra]')).toBeAttached();
      await expect(pl.locator('[data-pl-spray]')).toBeAttached();
      await expect(pl).toHaveClass(/is-hidden/, { timeout: 4000 });
      expect(Date.now() - t0).toBeLessThan(4500);
    });
  }

  test('dura lo justo: no se va antes de terminar de dibujar el logo (~2 s)', async ({ page }) => {
    // Se mide desde que arranca la animación hasta que se va (contar desde que terminó de cargar la página fallaba
    // cuando la compu estaba ocupada: la carga se demoraba y los 2 s ya habían pasado).
    await page.addInitScript(() => {
      const m: Record<string, number> = {};
      (window as unknown as { __m: typeof m }).__m = m;
      new MutationObserver(() => {
        const el = document.getElementById('preloader');
        if (el?.classList.contains('is-go') && !m.go) m.go = performance.now();
        if (el?.classList.contains('is-hidden') && !m.fin) m.fin = performance.now();
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    await abrir(page, '/nosotros');
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 6000 });
    const m = await page.evaluate(() => (window as unknown as { __m: Record<string, number> }).__m);
    expect(m.fin - m.go).toBeGreaterThan(2000);
  });

  test('la U termina dibujada entera y sólida', async ({ page }) => {
    await abrir(page, '/nosotros');
    await page.waitForTimeout(2000);
    const off = await page.locator('[data-pl-u] path.pl__trazo').evaluateAll((ps) => ps.map((p) => parseFloat(getComputedStyle(p).strokeDashoffset)));
    for (const o of off) expect(Math.abs(o)).toBeLessThan(0.01);
  });

  test('al recargar vuelve a aparecer, en la versión corta (sin manchas) y se va rápido', async ({ page }) => {
    await abrir(page, '/nosotros');
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 4000 });
    await page.reload();
    await expect(page.locator('#preloader')).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/pl-corta/);
    await expect(page.locator('#preloader .pl__rasqueta')).toBeVisible();
    expect(await page.locator('[data-pl-spray] > *').count()).toBe(0);
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 2600 });
  });

  test('al pasar a otra página también aparece (corta)', async ({ page }) => {
    await abrir(page, '/');
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 4000 });
    await page.goto('/personalizado');
    await expect(page.locator('#preloader')).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/pl-corta/);
  });

  test('con "reducir movimiento": el logo quieto y se va enseguida', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(page, '/nosotros');
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 1800 });
  });

  // Bitácora 44: en la compu del dueño iba a saltos ("solo veo fotos"): las manchas se volvían a pintar en cada cuadro.
  // Ahora cada mancha se pinta una sola vez y lo que se anima es solo su posición, tamaño y transparencia (eso lo hace
  // la placa de video y no se traba aunque la página de atrás esté cargando).
  test('es liviana: las manchas y los brillos solo animan posición, tamaño y transparencia', async ({ page }) => {
    await abrir(page, '/nosotros');
    await expect(page.locator('[data-pl-spray] > *').first()).toBeAttached();
    const props = await page.evaluate(() => {
      const el = document.getElementById('preloader')!;
      const anims = [...el.querySelectorAll('[data-pl-spray] *, .pl__brillo-u *, .pl__palabra, .pl__destello')].flatMap((e) => e.getAnimations());
      return [...new Set(anims.flatMap((a) => (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k))))]
        .filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k));
    });
    expect(props.length).toBeGreaterThan(0);
    for (const p of props) expect(['transform', 'opacity', 'scale', 'rotate', 'translate']).toContain(p);
    // Nada de lienzos del tamaño de la pantalla que se repinten en cada cuadro.
    expect(await page.locator('#preloader canvas').evaluateAll((cs) => cs.filter((c) => (c as HTMLCanvasElement).width >= innerWidth && (c as HTMLCanvasElement).height >= innerHeight).length)).toBe(0);
  });

  test('se puede volver a ver cuando quieras con ?carga', async ({ page }) => {
    await abrir(page, '/nosotros');
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 4000 });
    await page.goto('/nosotros?carga');
    await expect(page.locator('#preloader')).toBeVisible();
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 4000 });
  });

  test('Preguntas (la más rápida) y Destacados no tienen pantalla de carga', async ({ page }) => {
    await abrir(page, '/destacados');
    await expect(page.locator('#preloader')).toHaveCount(0);
    await page.goto('/preguntas-frecuentes');
    await expect(page.locator('#preloader')).toHaveCount(0);
  });
});

// Bitácora 48: en celular, una versión simple (pedido del dueño): la U se dibuja, después el infinito, y abajo una
// pasada de rasqueta estampa UNICUM. Sin manchas ni partículas, y se va en ~1,5 s (nunca más de 2,2 s).
test.describe('pantalla de carga en celular', () => {
  test.beforeEach(({ isMobile }) => { test.skip(!isMobile, 'solo celular'); });

  test('aparece la primera vez: la U, UNICUM con su rasqueta, sin manchas, y se va rápido', async ({ page }) => {
    const t0 = Date.now();
    await abrir(page, '/');
    const pl = page.locator('#preloader');
    await expect(pl).toBeVisible();
    await expect(pl.locator('[data-pl-u] path.pl__trazo').first()).toBeAttached();
    await expect(pl.locator('[data-pl-palabra] svg')).toBeAttached();
    await expect(pl.locator('.pl__rasqueta')).toBeVisible();
    expect(await pl.locator('[data-pl-spray] > *').count()).toBe(0);
    await expect(pl).toHaveClass(/is-hidden/, { timeout: 3000 });
    expect(Date.now() - t0).toBeLessThan(3500);
  });

  test('la U se dibuja antes que el infinito', async ({ page }) => {
    await abrir(page, '/nosotros');
    const empieza = await page.locator('[data-pl-u] path.pl__trazo').evaluateAll((ps) => ps.map((p) => parseFloat(getComputedStyle(p).animationDelay)));
    const u = Math.max(...empieza.slice(0, 5));
    const infinito = Math.min(...empieza.slice(5).filter((_, i) => i % 2 === 1));
    expect(infinito).toBeGreaterThan(u);
  });

  test('al recargar vuelve a aparecer', async ({ page }) => {
    await abrir(page, '/nosotros');
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 3000 });
    await page.reload();
    await expect(page.locator('#preloader')).toBeVisible();
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 3000 });
  });
});

// La palabra UNICUM va dibujada dentro de la página (sus letras sacadas del logo): no se baja ninguna imagen.
test('la palabra UNICUM no se baja como imagen', async ({ page }) => {
  const pedidos: string[] = [];
  page.on('request', (r) => pedidos.push(r.url()));
  await abrir(page, '/');
  await page.waitForTimeout(800);
  expect(pedidos.filter((u) => /unicum-palabra/.test(u))).toEqual([]);
});
