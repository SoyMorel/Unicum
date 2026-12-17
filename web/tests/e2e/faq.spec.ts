import { test, expect, type Page } from '@playwright/test';
import { prepare } from './helpers';
import faq from '../../src/content/faq.json' with { type: 'json' };

const answered = faq.items.filter((i) => !('pending' in i) || !i.pending);
const items = (page: Page) => page.locator('[data-faq-item]');
const visibleItems = (page: Page) => page.locator('[data-faq-item]:visible');

test.beforeEach(async ({ page }) => {
  await prepare(page);
});

test('muestra las preguntas respondidas (las pendientes no salen publicadas) y los datos para Google', async ({ page }) => {
  await page.goto('/preguntas-frecuentes');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Preguntas/i);
  await expect(items(page)).toHaveCount(answered.length);
  for (const i of answered) await expect(page.getByText(i.question, { exact: true })).toBeVisible();
  await expect(page.getByText('Falta tu respuesta')).toHaveCount(0);
  // Bitácora 61: además van las migas de pan; acá importa el bloque de las preguntas.
  const bloques = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  const ld = bloques.find((b) => b['@type'] === 'FAQPage');
  expect(ld['@type']).toBe('FAQPage');
  expect(ld.mainEntity).toHaveLength(answered.length);
});

test('al abrir una pregunta se cierra la anterior', async ({ page }) => {
  await page.goto('/preguntas-frecuentes');
  const [a, b] = [items(page).nth(0), items(page).nth(1)];
  await a.locator('summary').click();
  await expect(a).toHaveAttribute('open', '');
  await expect(a.getByText(answered[0].answer)).toBeVisible();
  await b.locator('summary').click();
  await expect(b).toHaveAttribute('open', '');
  await expect(a).not.toHaveAttribute('open', '');
});

test('el buscador filtra sin importar tildes y avisa si no encuentra nada', async ({ page }) => {
  await page.goto('/preguntas-frecuentes');
  const search = page.getByRole('searchbox', { name: /Buscar/ });
  await search.fill('TARJETA');
  await expect(visibleItems(page)).toHaveCount(1);
  await expect(visibleItems(page).first()).toContainText('¿Cómo puedo pagar?');
  await search.fill('diseno');
  await expect(visibleItems(page)).toHaveCount(answered.filter((i) => /diseño/i.test(i.question + i.answer)).length);
  await search.fill('xyzxyz');
  await expect(visibleItems(page)).toHaveCount(0);
  const empty = page.locator('[data-faq-empty]');
  await expect(empty).toBeVisible();
  await expect(empty.getByRole('link', { name: /WhatsApp/ })).toHaveAttribute('href', /wa\.me/);
  await search.fill('');
  await expect(visibleItems(page)).toHaveCount(answered.length);
});

test('las categorías filtran y se pueden combinar con la búsqueda', async ({ page }) => {
  await page.goto('/preguntas-frecuentes');
  const chip = page.getByRole('button', { name: 'Personalizados' });
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await expect(visibleItems(page)).toHaveCount(answered.filter((i) => i.category === 'personalizados').length);
  await page.getByRole('searchbox', { name: /Buscar/ }).fill('logo');
  await expect(visibleItems(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Todas' }).click();
  await expect(chip).toHaveAttribute('aria-pressed', 'false');
  await expect(visibleItems(page)).toHaveCount(1);
});

test('un link directo a una pregunta la abre', async ({ page }) => {
  await page.goto('/preguntas-frecuentes#demora');
  await expect(page.locator('#demora')).toHaveAttribute('open', '');
  await expect(page.locator('#demora')).toBeInViewport();
});

test('al final invita a escribir por WhatsApp', async ({ page }) => {
  await page.goto('/preguntas-frecuentes');
  const cta = page.locator('[data-faq-cta]').getByRole('link', { name: /WhatsApp/ });
  await expect(cta).toHaveAttribute('href', /^https:\/\/wa\.me\/\d+\?text=%C2%A1Hola%20Unicum!/);
  await expect(cta).toHaveAttribute('target', '_blank');
});

test('el título está centrado en la pantalla y no hay scroll horizontal', async ({ page }) => {
  await page.goto('/preguntas-frecuentes');
  await page.waitForTimeout(900);
  const mid = await page.evaluate(() => document.documentElement.clientWidth / 2);
  const centers = await page.locator('.faq__head > *:not(.faq__mark)').evaluateAll((els) => els.map((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0;
    return Math.round((r.left + r.right - ls) / 2);
  }));
  expect(centers.length).toBeGreaterThanOrEqual(3);
  for (const c of centers) expect(Math.abs(c - mid)).toBeLessThanOrEqual(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('las preguntas se ven y se abren igual; el buscador no aparece', async ({ page }) => {
    await page.goto('/preguntas-frecuentes');
    await expect(items(page)).toHaveCount(answered.length);
    await expect(page.getByRole('searchbox')).toBeHidden();
    await items(page).first().locator('summary').click();
    await expect(items(page).first().getByText(answered[0].answer)).toBeVisible();
  });
});

// Velocidad en celular (bitácora 21): el "?" gigante
// se mueve sin cambiar su brillo en cada cuadro (cambiarlo obligaba a redibujarlo entero todo el tiempo).
// (Bitácora 48: la pantalla de carga ahora aparece también en celular, en su versión simple.)
test('el "?" solo se mueve (no cambia el brillo)', async ({ browser, isMobile }, info) => {
  const context = await browser.newContext({ ...info.project.use });
  const page = await context.newPage();
  await page.route(/googletagmanager\.com|google-analytics\.com/, (route) => route.abort());
  await page.goto('/preguntas-frecuentes');
  // Bitácora 49: Preguntas es la página más rápida y no tiene pantalla de carga.
  await expect(page.locator('#preloader')).toHaveCount(0);
  const animado = await page.evaluate(() => document.querySelector('.faq__mark')!.getAnimations()
    .flatMap((a) => (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k))));
  expect(animado).not.toContain('filter');
  // En celular, además, sin el resplandor (un drop-shadow de 50px sobre un "?" enorme costaba hasta 1,2 s de dibujo).
  const filtro = await page.locator('.faq__mark').evaluate((e) => getComputedStyle(e).filter);
  if (isMobile) expect(filtro).toBe('none');
  else expect(filtro).toContain('drop-shadow');
  // Y sin vidrio esmerilado en celular: el "?" se mueve debajo y obligaba a volver a desenfocar cada cuadro.
  const vidrio = await page.locator('[data-faq-item]').first().evaluate((e) => getComputedStyle(e).backdropFilter);
  if (isMobile) expect(vidrio).toBe('none');
  else expect(vidrio).toContain('blur');
  await context.close();
});

// La portada es lo primero que se ve: entra sola con CSS (sin esperar al script de entrada ni usar desenfoque),
// así el "?" se dibuja apenas abre la página (antes a veces tardaba 3-4 s en celular, bitácora 21).
test('la portada entra sola, sin esperar al script de entrada', async ({ page }) => {
  await page.goto('/preguntas-frecuentes');
  const head = page.locator('.faq__head');
  expect(await head.getAttribute('data-reveal')).toBeNull();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
  expect(await head.evaluate((e) => getComputedStyle(e).filter)).toBe('none');
});

test('un link con un final roto (#%E0%A4%A) no rompe la página', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await page.goto('/preguntas-frecuentes#%E0%A4%A');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(300);
  expect(errores).toEqual([]);
});
