import { test, expect } from '@playwright/test';
import { prepare } from './helpers';
import { readFileSync, readdirSync } from 'node:fs';

// Footer completo (bitácora 22): marca, páginas, lo que estampamos, contacto y volver arriba. Igual en todas las páginas.
const json = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const site = json<{ whatsapp: string; whatsappGreeting: string; instagram?: string }>('../../src/data/site.json');
const rubros = readdirSync(new URL('../../src/content/trabajos/rubros/', import.meta.url))
  .filter((f) => f.endsWith('.json'))
  .map((f) => json<{ nombre: string; orden: number }>(`../../src/content/trabajos/rubros/${f}`))
  .sort((a, b) => a.orden - b.orden);
const paginas = ['/', '/destacados', '/personalizado', '/nosotros', '/preguntas-frecuentes'];

test.describe('Footer', () => {
  test.beforeEach(async ({ page }) => { await prepare(page); });

  for (const path of paginas) {
    test(`en ${path}: lleva a las mismas páginas que el menú`, async ({ page }) => {
      await page.goto(path);
      const footer = page.getByRole('contentinfo');
      const menu = await page.locator('nav.nav a.nav__link').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      const enFooter = await footer.getByRole('navigation').getByRole('link').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      expect(enFooter).toEqual(menu);
    });
  }

  test('nombra todo lo que estampamos, en el mismo orden que Trabajos', async ({ page }) => {
    await page.goto('/nosotros');
    const items = page.getByRole('contentinfo').getByRole('list', { name: 'Lo que estampamos' }).getByRole('listitem');
    await expect(items).toHaveText(rubros.map((r) => r.nombre));
  });

  test('tiene un WhatsApp con el saludo ya escrito, que abre aparte y sin pasar datos', async ({ page }) => {
    await page.goto('/personalizado');
    const wa = page.getByRole('contentinfo').locator('a[href^="https://wa.me/"]');
    await expect(wa).toHaveCount(1);
    const href = (await wa.getAttribute('href'))!;
    expect(href.startsWith(`https://wa.me/${site.whatsapp}?text=`)).toBe(true);
    expect(decodeURIComponent(new URL(href).searchParams.get('text')!)).toBe(`${site.whatsappGreeting} Quiero hacer una consulta`);
    await expect(wa).toHaveAttribute('target', '_blank');
    await expect(wa).toHaveAttribute('rel', /noopener/);
  });

  test('Instagram aparece solo si está cargado en site.json', async ({ page }) => {
    await page.goto('/');
    const ig = page.getByRole('contentinfo').locator('a[href*="instagram.com"]');
    if (site.instagram) await expect(ig).toHaveAttribute('href', `https://www.instagram.com/${site.instagram}/`);
    else await expect(ig).toHaveCount(0);
  });

  test('"Volver arriba" lleva al principio de la página', async ({ page }) => {
    await page.goto('/preguntas-frecuentes');
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole('contentinfo').getByRole('link', { name: /Volver arriba/ }).click();
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 4000 }).toBeLessThan(10);
  });

  test('el año del pie es el actual', async ({ page }) => {
    await page.goto('/destacados');
    await expect(page.getByRole('contentinfo')).toContainText(`© ${new Date().getFullYear()} UNICUM`);
  });

  test('sin scroll hacia el costado', async ({ page }) => {
    await page.goto('/nosotros');
    await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
