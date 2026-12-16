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
    // Bitácora 47: el acercamiento ya no es una variable de CSS; se ve en la ciudad, que se va apagando (1 → 0,15).
    const ciudad = () => page.locator('.lights__city').evaluate((el) => Number(getComputedStyle(el).opacity));
    await expect.poll(ciudad).toBeGreaterThan(0.9);
    expect(await cssVar(page, '[data-chapter]', '--fill')).toBeLessThan(0.2);
    await chapters.first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.15));
    await expect.poll(() => cssVar(page, '[data-chapter]', '--fill'), { timeout: 4000 }).toBeGreaterThan(0.6);
    await chapters.last().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY));
    await expect.poll(ciudad, { timeout: 4000 }).toBeLessThan(0.6);
  });

  test('después de la estampadora llega el show', async ({ page }) => {
    await prepare(page);
    await page.goto('/nosotros');
    await page.locator('[data-show]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-show]')).toHaveAttribute('data-start', /\d+/);
    await scrollPinned(page, '[data-show]', 1);
    await expect(page.locator('[data-show] h2')).toBeVisible();
  });

  test('lo que nos hace distintos: las tarjetas aparecen de a una, cada una desde un lado', async ({ page }, info) => {
    await prepare(page);
    await page.goto('/nosotros');
    const cards = page.locator('[data-distinct-card]');
    await expect(cards).toHaveCount(4);
    const opacity = (i: number) => cards.nth(i).evaluate((e) => Number(getComputedStyle(e).opacity));
    const offsetX = (i: number) => cards.nth(i).evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
    if (info.project.name === 'desktop') {
      // En compu la sección queda fija y las tarjetas entran de a una a la grilla.
      await page.locator('[data-distinct]').scrollIntoViewIfNeeded();
      await expect(page.locator('[data-distinct]')).toHaveAttribute('data-start', /\d+/);
      await scrollPinned(page, '[data-distinct]', 0.02);
      expect(await opacity(3)).toBeLessThan(0.1);
      expect(await offsetX(0)).toBeLessThan(-100); // la primera viene de la izquierda
      expect(await offsetX(1)).toBeGreaterThan(100); // la segunda, de la derecha
      await scrollPinned(page, '[data-distinct]', 0.4);
      expect(await opacity(0)).toBeGreaterThan(0.95);
      expect(await opacity(3)).toBeLessThan(0.1);
      await scrollPinned(page, '[data-distinct]', 1);
      for (let i = 0; i < 4; i++) {
        await expect(cards.nth(i)).toBeInViewport();
        expect(await opacity(i)).toBeGreaterThan(0.95);
      }
    } else {
      // En celular van una debajo de otra (sin carrusel), y cada una entra al llegar.
      // (Primero un movimiento, como haría una persona: ahí se arman las animaciones y la página toma su alto final.)
      await page.mouse.move(20, 20);
      await page.waitForTimeout(300);
      for (let i = 0; i < 4; i++) {
        await cards.nth(i).evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2));
        await expect.poll(() => opacity(i), { timeout: 4000 }).toBeGreaterThan(0.95);
        await expect(cards.nth(i)).toBeInViewport();
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test('cierra invitando a escribir por WhatsApp (y deja ver los trabajos)', async ({ page }) => {
    await prepare(page);
    await page.goto('/nosotros');
    const cta = page.locator('[data-about-cta]');
    await cta.scrollIntoViewIfNeeded();
    const wa = cta.getByRole('link', { name: 'Escribinos por WhatsApp' });
    expect(new URL((await wa.getAttribute('href'))!).searchParams.get('text')).toBe('¡Hola Unicum! Leí su historia y quiero armar algo con ustedes');
    await expect(cta.getByRole('link', { name: 'Ver nuestros trabajos' })).toHaveAttribute('href', '/');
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

// Velocidad en celular (bitácora 20): en Nosotros, la pantalla de carga se muestra solo en compu, y en celular el fondo
// de manchas de color es un fondo quieto (las manchas animadas se ocultan). En compu, todo igual que antes.
test('en celular, Nosotros abre sin pantalla de carga y con el fondo quieto', async ({ page, isMobile }) => {
  await page.route(/googletagmanager\.com|google-analytics\.com/, (route) => route.abort());
  await page.goto('/nosotros');
  // Bitácora 48: la pantalla de carga aparece en compu y también en celular (en su versión simple).
  await expect(page.locator('#preloader')).toBeVisible();
  // Bitácora 46: el fondo de manchas de color es quieto en celular y también en compu.
  expect(await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect)?.target?.closest?.('.bg')).length)).toBe(0);
});

// Bitácora 42: las tarjetas de "Lo que nos hace distintos" se trababan. Sin vidrio esmerilado (había que volver a
// desenfocar el fondo en cada cuadro mientras volaban) y la franja de calor se anima sola (antes una variable de la
// tarjeta obligaba a recalcular toda la tarjeta en cada cuadro).
test('las tarjetas de "Lo que nos hace distintos" se mueven livianas', async ({ page }) => {
  await prepare(page);
  await page.goto('/nosotros');
  await page.mouse.move(10, 10);
  const card = page.locator('[data-distinct-card]').first();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  expect(await card.evaluate((el) => getComputedStyle(el).backdropFilter)).toBe('none');
  expect(await card.evaluate((el) => el.style.getPropertyValue('--heat'))).toBe('');
});

test('las tarjetas se arman sin tener que bajar tanto', async ({ page }, info) => {
  await prepare(page);
  await page.goto('/nosotros');
  await page.mouse.move(20, 20);
  if (info.project.name === 'desktop') {
    await page.locator('[data-distinct]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-distinct]')).toHaveAttribute('data-run', /\d+/);
    const [run, vh] = await page.locator('[data-distinct]').evaluate((el) => [Number(el.dataset.run), innerHeight]);
    expect(run).toBeLessThanOrEqual(vh * 1.6); // antes: 2,2 pantallas
  } else {
    await page.waitForTimeout(300);
    const card = page.locator('[data-distinct-card]').first();
    // Con la tarjeta entrando apenas (su borde de arriba a 3/4 de la pantalla) ya está armada.
    await card.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.66));
    await expect.poll(() => card.evaluate((e) => Number(getComputedStyle(e).opacity)), { timeout: 3000 }).toBeGreaterThan(0.95);
  }
});
