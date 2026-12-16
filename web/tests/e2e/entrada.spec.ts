import { test, expect } from '@playwright/test';
import { prepare } from './helpers';

// Bitácora 50 (pedido del dueño): en las páginas sin pantalla de carga, los textos y el contenido aparecen suave y en
// orden de lectura (no de golpe), y el cambio entre páginas es un fundido suave en vez de un corte seco.
const SIN_CARGA = ['/destacados', '/preguntas-frecuentes', '/no-existe'];

for (const url of SIN_CARGA) {
  test(`${url}: el contenido entra suave, en orden, y termina bien visible`, async ({ page }) => {
    await prepare(page);
    await page.goto(url);
    const entran = page.locator('[data-entra]');
    expect(await entran.count()).toBeGreaterThanOrEqual(3);
    // Solo se mueve y aparece (lo hace la placa de video): nada de tamaños ni desenfoques.
    const props = await entran.evaluateAll((els) => [...new Set(els.flatMap((e) => e.getAnimations()
      .flatMap((a) => (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k)))))]
      .filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)));
    expect(props.sort()).toEqual(['opacity', 'transform']);
    // En orden de lectura: cada uno empieza igual o después que el anterior.
    const demoras = await entran.evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).animationDelay)));
    for (let i = 1; i < demoras.length; i++) expect(demoras[i]).toBeGreaterThanOrEqual(demoras[i - 1]);
    // Corto: todo entra en menos de 1 s.
    const fin = await entran.evaluateAll((els) => Math.max(...els.map((e) => parseFloat(getComputedStyle(e).animationDelay) + parseFloat(getComputedStyle(e).animationDuration))));
    expect(fin).toBeLessThanOrEqual(1);
    await page.waitForTimeout(1100);
    // Terminó y quedó en su estado normal (algunas piezas decorativas son medio transparentes a propósito).
    expect(await entran.evaluateAll((els) => els.flatMap((e) => e.getAnimations()).every((a) => a.playState === 'finished'))).toBe(true);
    for (const o of await entran.evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)))) expect(o).toBeGreaterThan(0.5);
  });
}

test('las páginas con pantalla de carga no repiten la entrada (ya la tiene la pantalla de carga)', async ({ page }) => {
  await prepare(page);
  for (const url of ['/', '/personalizado', '/nosotros']) {
    await page.goto(url);
    expect(await page.locator('[data-entra]').count(), url).toBe(0);
  }
});

test('con "reducir movimiento" el contenido aparece directo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prepare(page);
  await page.goto('/destacados');
  const animadas = await page.locator('[data-entra]').evaluateAll((els) => els.flatMap((e) => e.getAnimations()).length);
  expect(animadas).toBe(0);
});

test('el cambio entre páginas es un fundido suave (transición del navegador)', async ({ page }) => {
  await prepare(page);
  await page.goto('/destacados');
  const tiene = await page.evaluate(() => [...document.styleSheets].some((s) => {
    try { return [...s.cssRules].some((r) => r.cssText.includes('@view-transition')); } catch { return false; }
  }));
  expect(tiene).toBe(true);
});
