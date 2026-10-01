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

// Lleva una sección "clavada" (estampadora, carrusel) al porcentaje indicado de su recorrido.
async function scrollPinned(page: Page, selector: string, fraction: number) {
  await page.evaluate(([sel, f]) => {
    const el = document.querySelector<HTMLElement>(sel as string)!;
    window.scrollTo(0, Number(el.dataset.start) + Number(el.dataset.run) * (f as number));
  }, [selector, fraction] as const);
  await page.waitForTimeout(1200);
}
const cssVar = (page: Page, selector: string, name: string) =>
  page.locator(selector).first().evaluate((el, n) => Number(getComputedStyle(el).getPropertyValue(n) || 0), name);

test.describe('nosotros completo', () => {
  test('la historia: las frases gigantes se llenan de color al pasar y las luces se acercan', async ({ page }) => {
    await prepare(page);
    await page.goto('/nosotros');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/oficina/i);
    // Las animaciones de más abajo se arman cuando la persona se mueve.
    await page.mouse.move(20, 20);
    await page.waitForTimeout(300);
    const chapters = page.locator('[data-chapter]');
    await expect(chapters).toHaveCount(4);
    await expect.poll(() => cssVar(page, '[data-lights]', '--approach')).toBeLessThan(0.1);
    expect(await cssVar(page, '[data-chapter]', '--fill')).toBeLessThan(0.2);
    await chapters.first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.15));
    await expect.poll(() => cssVar(page, '[data-chapter]', '--fill'), { timeout: 4000 }).toBeGreaterThan(0.6);
    await chapters.last().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY));
    await expect.poll(() => cssVar(page, '[data-lights]', '--approach'), { timeout: 4000 }).toBeGreaterThan(0.5);
  });

  test('después de la estampadora llega el show y el carrusel de lo que nos hace distintos', async ({ page }) => {
    await prepare(page);
    await page.goto('/nosotros');
    await page.locator('[data-show]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-show]')).toHaveAttribute('data-start', /\d+/);
    await scrollPinned(page, '[data-show]', 1);
    await expect(page.locator('[data-show] h2')).toBeVisible();
    const cards = page.locator('[data-distinct-card]');
    await expect(cards).toHaveCount(4);
    await page.locator('[data-distinct]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-distinct]')).toHaveAttribute('data-start', /\d+/);
    await scrollPinned(page, '[data-distinct]', 0.02);
    await expect(cards.first()).toBeInViewport({ ratio: 0.8 });
    await scrollPinned(page, '[data-distinct]', 1);
    await expect(cards.last()).toBeInViewport({ ratio: 0.8 });
    await expect(cards.first()).not.toBeInViewport({ ratio: 0.5 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test('cierra invitando a personalizar o ir al Shop', async ({ page }) => {
    await prepare(page);
    await page.goto('/nosotros');
    const cta = page.locator('[data-about-cta]');
    await cta.scrollIntoViewIfNeeded();
    await expect(cta.getByRole('link', { name: 'Personalizá tu prenda' })).toHaveAttribute('href', '/personalizado');
    await expect(cta.getByRole('link', { name: 'Ver el Shop' })).toHaveAttribute('href', '/');
  });

  test('con "reducir movimiento" todo se lee sin animaciones', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepare(page);
    await page.goto('/nosotros');
    expect(await cssVar(page, '[data-chapter]', '--fill')).toBe(1);
    for (const card of await page.locator('[data-distinct-card]').all()) {
      await card.scrollIntoViewIfNeeded();
      await expect(card).toBeInViewport();
    }
  });
});
