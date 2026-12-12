import { test, expect } from '@playwright/test';
import { prepare } from './helpers';

// Pedido del dueño (2026-12-12): "cada final debe ser distinto, pero que todos lleven a la misma acción".
// El final de cada página es su última sección antes del pie: título propio y un botón a WhatsApp.
const finales: Record<string, string> = {
  '/': '[data-cierre]',
  '/destacados': '[data-destacados-cierre]',
  '/nosotros': '[data-about-cta]',
  '/preguntas-frecuentes': '[data-faq-cta]',
};

test('cada página termina distinto y todas llevan a WhatsApp', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', 'no depende del dispositivo');
  await prepare(page);
  const titulos: string[] = [];
  for (const [path, sel] of Object.entries(finales)) {
    await page.goto(path);
    const fin = page.locator(sel);
    await expect(fin, `${path}: el final existe`).toHaveCount(1);
    titulos.push((await fin.getByRole('heading').first().innerText()).replace(/\s+/g, ' ').trim().toLowerCase());
    const wa = fin.locator('a[href^="https://wa.me/"]');
    expect(await wa.count(), `${path}: el final lleva a WhatsApp`).toBeGreaterThan(0);
    for (const a of await wa.all()) {
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', 'noopener noreferrer');
    }
  }
  expect(new Set(titulos).size, `títulos: ${titulos.join(' | ')}`).toBe(titulos.length);
  for (const t of titulos) expect(t).not.toMatch(/armamos/);
});

test('cada final manda su propio mensaje de WhatsApp', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', 'no depende del dispositivo');
  await prepare(page);
  const mensajes: string[] = [];
  for (const [path, sel] of Object.entries(finales)) {
    await page.goto(path);
    const href = await page.locator(`${sel} a[href^="https://wa.me/"]`).first().getAttribute('href');
    mensajes.push(new URL(href!).searchParams.get('text')!);
  }
  expect(new Set(mensajes).size, mensajes.join(' | ')).toBe(mensajes.length);
});
