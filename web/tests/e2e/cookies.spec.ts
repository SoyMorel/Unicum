import { test, expect, type Page } from '@playwright/test';
import { prepare } from './helpers';

// Aviso de cookies (bitácora 34): Google Analytics arranca sin cookies (modo de consentimiento "denegado") hasta que
// la persona acepta. La elección se guarda y se puede cambiar desde el footer ("Cookies"). El aviso aparece recién
// cuando la persona empieza a usar la página (así no compite con la carga: Lighthouse bajaba 2 puntos).
// Bitácora 68 (pedido del dueño): el script de Google Analytics se baja recién cuando la persona toca "Aceptar".
// Antes de eso no se manda nada a Google (ni siquiera las visitas sin cookies).
const gaCargado = (page: Page) => page.locator('script[src*="googletagmanager"]').count();

const consent = (page: Page) => page.evaluate(() =>
  ((window as unknown as { dataLayer?: IArguments[] }).dataLayer ?? [])
    .map((a) => Array.from(a))
    .filter((a) => a[0] === 'consent')
    .map((a) => [a[1], (a[2] as Record<string, string>).analytics_storage]));

test.describe('aviso de cookies', () => {
  test.beforeEach(async ({ page }) => { await prepare(page, { cookies: 'sin-contestar' }); });

  test('aparece la primera vez, recién al empezar a usar la página, y Analytics arranca sin cookies', async ({ page }) => {
    await page.goto('/');
    const aviso = page.getByRole('region', { name: 'Aviso de cookies' });
    await page.waitForTimeout(2500);
    await expect(aviso).toBeHidden();
    await page.mouse.move(40, 40);
    await expect(aviso).toBeVisible({ timeout: 4000 });
    await expect(aviso.getByRole('button', { name: 'Aceptar' })).toBeVisible();
    await expect(aviso.getByRole('button', { name: 'No, gracias' })).toBeVisible();
    expect(await consent(page)).toEqual([['default', 'denied']]);
    expect(await gaCargado(page)).toBe(0);
  });

  // Bitácora 65: en un celular chico (320 × 568) tapaba casi la mitad de la pantalla.
  test('en un celular chico tapa poco, no pisa el botón de WhatsApp y los botones son cómodos para el dedo', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/preguntas-frecuentes');
    await page.evaluate(() => window.dispatchEvent(new Event('scroll')));
    const aviso = page.getByRole('region', { name: 'Aviso de cookies' });
    await expect(aviso).toBeVisible({ timeout: 4000 });
    const ck = (await aviso.boundingBox())!;
    expect(ck.height / 568).toBeLessThanOrEqual(0.3);
    const wa = (await page.locator('.wa').boundingBox())!;
    expect(ck.x + ck.width).toBeLessThanOrEqual(wa.x);
    for (const b of await aviso.getByRole('button').all()) expect(Math.round((await b.boundingBox())!.height)).toBeGreaterThanOrEqual(44);
  });

  test('"No, gracias" lo cierra, se recuerda y Analytics sigue sin cookies', async ({ page }) => {
    await page.goto('/');
    await page.mouse.move(40, 40);
    const aviso = page.getByRole('region', { name: 'Aviso de cookies' });
    await aviso.getByRole('button', { name: 'No, gracias' }).click();
    await expect(aviso).toBeHidden();
    await page.reload();
    await page.waitForTimeout(2500);
    await expect(aviso).toBeHidden();
    expect(await consent(page)).toEqual([['default', 'denied']]);
    expect(await gaCargado(page)).toBe(0);
  });

  test('"Aceptar" activa las cookies de Analytics y se recuerda', async ({ page }) => {
    await page.goto('/');
    await page.mouse.move(40, 40);
    const aviso = page.getByRole('region', { name: 'Aviso de cookies' });
    expect(await gaCargado(page)).toBe(0);
    await aviso.getByRole('button', { name: 'Aceptar' }).click();
    await expect(aviso).toBeHidden();
    expect(await consent(page)).toEqual([['default', 'denied'], ['update', 'granted']]);
    await expect.poll(() => gaCargado(page)).toBe(1);
    await page.reload();
    await page.waitForTimeout(800);
    await expect(aviso).toBeHidden();
    expect(await consent(page)).toEqual([['default', 'granted']]);
    await expect.poll(() => gaCargado(page), { timeout: 6000 }).toBe(1);
  });

  test('desde el footer se puede volver a elegir', async ({ page }) => {
    await page.goto('/preguntas-frecuentes');
    await page.mouse.move(40, 40);
    const aviso = page.getByRole('region', { name: 'Aviso de cookies' });
    await aviso.getByRole('button', { name: 'No, gracias' }).click();
    await expect(aviso).toBeHidden();
    await page.locator('footer').getByRole('button', { name: 'Cookies' }).click();
    await expect(aviso).toBeVisible();
    await expect(aviso.getByRole('button', { name: 'Aceptar' })).toBeFocused();
  });
});
