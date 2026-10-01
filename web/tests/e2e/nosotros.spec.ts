import { test, expect, type Page } from '@playwright/test';
import { prepare } from './helpers';

const phase = (page: Page) => page.locator('[data-press]').getAttribute('data-phase');

// Baja hasta el porcentaje indicado del recorrido de la estampadora (la sección queda fija mientras tanto).
async function scrollPress(page: Page, fraction: number) {
  await page.evaluate((f) => {
    const el = document.querySelector<HTMLElement>('[data-press]')!;
    window.scrollTo(0, Number(el.dataset.start) + Number(el.dataset.run) * f);
  }, fraction);
  await page.waitForTimeout(1200);
}

test.describe('estampadora DTF (prueba)', () => {
  test('al bajar pasa por impresión, polvo, plancha y queda estampado', async ({ page }) => {
    await prepare(page);
    await page.goto('/nosotros');
    const press = page.locator('[data-press]');
    await press.scrollIntoViewIfNeeded();
    await expect(press).toHaveAttribute('data-run', /\d+/);
    expect(await phase(page)).toBe('print');
    await scrollPress(page, 0.5);
    expect(['powder', 'press']).toContain(await phase(page));
    await scrollPress(page, 1);
    await expect.poll(() => phase(page)).toBe('done');
    await expect(page.locator('[data-press-caption="done"]')).toBeVisible();
    await expect.poll(() => page.locator('[data-press-print]').evaluate((e) => Number(getComputedStyle(e).opacity))).toBeGreaterThan(0.95);
    // Y vuelve para atrás si subís.
    await scrollPress(page, 0.05);
    await expect.poll(() => phase(page)).toBe('print');
  });

  test('con "reducir movimiento" se ve directo el resultado final', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepare(page);
    await page.goto('/nosotros');
    await expect(page.locator('[data-press]')).toHaveAttribute('data-phase', 'done');
    await expect(page.locator('[data-press-print]')).toBeVisible();
  });
});
