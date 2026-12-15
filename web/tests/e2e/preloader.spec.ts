import { test, expect } from '@playwright/test';

// Bitácora 43: pantalla de carga nueva (pedido del dueño, con el video de referencia). Manchas de pintura estilo grafiti
// hechas con partículas, la U con el infinito que se dibuja sola (plateada, sólida), "UNICUM" que aparece debajo y un
// destello. Unos 2 s, nunca más de 3. Una vez por visita, solo en compu, en Trabajos, Personalizá, Nosotros y Preguntas.
const abrir = async (page: import('@playwright/test').Page, url: string) => {
  await page.addInitScript(() => { try { localStorage.setItem('unicum:cookies', 'no'); } catch { /* */ } });
  await page.goto(url);
};

test.describe('pantalla de carga', () => {
  test.beforeEach(({ isMobile }) => { test.skip(isMobile, 'en celular no se muestra'); });

  for (const url of ['/', '/personalizado', '/nosotros', '/preguntas-frecuentes']) {
    test(`${url}: aparece la primera vez con el logo y se va sola en 3 s o menos`, async ({ page }) => {
      const t0 = Date.now();
      await abrir(page, url);
      const pl = page.locator('#preloader');
      await expect(pl).toBeVisible();
      await expect(pl.locator('[data-pl-u] path.pl__trazo').first()).toBeAttached();
      await expect(pl.locator('[data-pl-palabra]')).toBeAttached();
      await expect(pl.locator('canvas[data-pl-spray]')).toBeAttached();
      await expect(pl).toHaveClass(/is-hidden/, { timeout: 4000 });
      expect(Date.now() - t0).toBeLessThan(4500);
    });
  }

  test('dura lo justo: no se va antes de terminar de dibujar el logo (~2 s)', async ({ page }) => {
    await abrir(page, '/preguntas-frecuentes');
    const pl = page.locator('#preloader');
    await page.waitForTimeout(1300);
    await expect(pl).not.toHaveClass(/is-hidden/);
  });

  test('la U termina dibujada entera y sólida', async ({ page }) => {
    await abrir(page, '/preguntas-frecuentes');
    await page.waitForTimeout(2000);
    const off = await page.locator('[data-pl-u] path.pl__trazo').evaluateAll((ps) => ps.map((p) => parseFloat(getComputedStyle(p).strokeDashoffset)));
    for (const o of off) expect(Math.abs(o)).toBeLessThan(0.01);
  });

  test('en la misma visita no vuelve a aparecer', async ({ page }) => {
    await abrir(page, '/preguntas-frecuentes');
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 4000 });
    await page.goto('/nosotros');
    await expect(page.locator('#preloader')).toBeHidden();
  });

  test('con "reducir movimiento": el logo quieto y se va enseguida', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(page, '/preguntas-frecuentes');
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 1800 });
  });

  test('Destacados no tiene pantalla de carga', async ({ page }) => {
    await abrir(page, '/destacados');
    await expect(page.locator('#preloader')).toHaveCount(0);
  });
});

test('en celular no aparece ni baja el logo', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo celular');
  const pedidos: string[] = [];
  page.on('request', (r) => pedidos.push(r.url()));
  await abrir(page, '/');
  await expect(page.locator('#preloader')).toBeHidden();
  await page.waitForTimeout(500);
  expect(pedidos.filter((u) => /unicum-palabra/.test(u))).toEqual([]);
});
