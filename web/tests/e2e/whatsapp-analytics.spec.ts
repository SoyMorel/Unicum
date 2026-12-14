import { test, expect, type Page } from '@playwright/test';
import { prepare } from './helpers';

// Pedido pendiente: saber desde qué página y qué botón escribe la gente por WhatsApp (bitácora 21).
// Cada toque a un link de WhatsApp manda a Analytics el evento "whatsapp_click" con la página, el botón y la
// sección. Nunca el link ni el texto del mensaje (puede llevar lo que la persona escribió).
const casos: [string, string][] = [
  ['/', '[data-cierre]'],
  ['/destacados', '[data-destacado]'],
  ['/destacados', '[data-destacados-cierre]'],
  ['/nosotros', '[data-about-cta]'],
  ['/preguntas-frecuentes', '[data-faq-cta]'],
];

type Evento = { name: string; params: Record<string, unknown> };
const eventos = (page: Page) => page.evaluate(() =>
  ((window as unknown as { dataLayer?: IArguments[] }).dataLayer ?? [])
    .map((a) => Array.from(a))
    .filter((a) => a[0] === 'event')
    .map((a) => ({ name: a[1] as string, params: (a[2] ?? {}) as Record<string, unknown> })));

test.beforeEach(async ({ page }) => {
  await prepare(page);
  // Sin abrir WhatsApp de verdad: se frena la navegación, pero el clic sigue su camino (y se cuenta).
  await page.addInitScript(() => {
    window.addEventListener('click', (e) => {
      if ((e.target as Element | null)?.closest?.('a[href^="https://wa.me/"]')) e.preventDefault();
    }, true);
  });
});

for (const [path, sel] of casos) {
  test(`un toque a WhatsApp en ${path} ${sel} se cuenta en Analytics`, async ({ page }) => {
    await page.goto(path);
    const link = page.locator(`${sel} a[href^="https://wa.me/"]`).first();
    await link.scrollIntoViewIfNeeded();
    await link.click();
    const clics = (await eventos(page)).filter((e) => e.name === 'whatsapp_click');
    expect(clics).toHaveLength(1);
    const { params } = clics[0] as Evento;
    expect(params.pagina).toBe(path);
    expect(params.boton).toBe((await link.innerText()).replace(/\s+/g, ' ').trim());
    expect(typeof params.seccion).toBe('string');
    expect(params.transport_type).toBe('beacon');
    const todo = JSON.stringify(params);
    expect(todo).not.toContain('wa.me');
    expect(todo).not.toContain('Hola');
  });
}

test('mandar el diseño del armador se cuenta en Analytics (con la prenda, sin lo que escribió la persona)', async ({ page }) => {
  await page.goto('/personalizado#armador');
  const b = page.locator('[data-builder]');
  await b.scrollIntoViewIfNeeded();
  await expect(b.locator('xpath=ancestor::astro-island[1]')).not.toHaveAttribute('ssr', /.*/);
  await b.locator('label').filter({ hasText: /^Campera$/ }).click();
  await b.locator('[data-version]').selectOption({ label: 'Con cierre niño' });
  await b.locator('label').filter({ hasText: /^10$/ }).click();
  await b.getByLabel(/Contanos tu idea/).fill('Letras doradas');
  await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
  const clics = (await eventos(page)).filter((e) => e.name === 'whatsapp_click');
  expect(clics).toHaveLength(1);
  const { params } = clics[0] as Evento;
  expect(params).toMatchObject({ pagina: '/personalizado', boton: 'Quiero mi diseño', seccion: 'armador', transport_type: 'beacon' });
  expect(typeof params.prenda).toBe('string');
  expect(JSON.stringify(params)).not.toMatch(/doradas|wa\.me/);
});

test('el botón flotante de WhatsApp también se cuenta', async ({ page }) => {
  await page.goto('/nosotros');
  await page.locator('a.wa').click();
  const clics = (await eventos(page)).filter((e) => e.name === 'whatsapp_click');
  expect(clics).toHaveLength(1);
  expect((clics[0] as Evento).params).toMatchObject({ pagina: '/nosotros', boton: 'Escribinos por WhatsApp', seccion: 'boton-flotante' });
});
