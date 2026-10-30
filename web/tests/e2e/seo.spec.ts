import { test, expect, type Page } from '@playwright/test';
import { prepare } from './helpers';
import site from '../../src/data/site.json' with { type: 'json' };

const jsonLd = async (page: Page) =>
  (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));

test.describe('buscadores, IA y redes', () => {
  test.skip(({ isMobile }) => isMobile, 'no depende del dispositivo: alcanza con probarlo en compu');

  test('robots.txt deja entrar a buscadores e IA', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(res.ok()).toBe(true);
    const txt = await res.text();
    expect(txt).toContain('User-agent: *');
    for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) expect(txt).toContain(`User-agent: ${bot}`);
  });

  test('llms.txt resume la marca, las páginas y las ediciones para las IA', async ({ request }) => {
    const txt = await (await request.get('/llms.txt')).text();
    expect(txt.startsWith('# UNICUM')).toBe(true);
    expect(txt).toContain('/personalizado');
    expect(txt).toContain('## Ediciones');
    expect(txt).toContain('## Preguntas frecuentes');
  });

  test('la imagen para compartir es un PNG de 1200 × 630', async ({ request }) => {
    const res = await request.get('/og.png');
    expect(res.headers()['content-type']).toContain('image/png');
    const png = await res.body();
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });

  test('el Shop tiene vista previa para compartir y los datos de la marca', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /UNICUM/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    const types = (await jsonLd(page)).map((d) => d['@type']);
    expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite']));
  });

  test('cada producto se comparte con su foto y tiene sus datos de producto', async ({ page }) => {
    await prepare(page);
    await page.goto('/p/scaloneta-05');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/_astro\/.+\.webp$/);
    expect(await page.locator('meta[property="og:image"]').count()).toBe(1);
    const product = (await jsonLd(page)).find((d) => d['@type'] === 'Product');
    expect(product?.brand?.name).toBe('UNICUM');
  });

  test('Analytics: se carga solo si hay código en site.json, y después de que la página terminó de abrir', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    const tag = page.locator('script[src*="googletagmanager"]');
    if (site.analyticsId) {
      expect(await page.evaluate(() => typeof (window as unknown as { gtag?: unknown }).gtag)).toBe('function');
      await expect(tag).toHaveAttribute('src', new RegExp(`id=${site.analyticsId}$`), { timeout: 6000 });
    } else {
      await page.waitForTimeout(2500);
      expect(await tag.count()).toBe(0);
      expect(await page.evaluate(() => typeof (window as unknown as { gtag?: unknown }).gtag)).toBe('undefined');
    }
    expect(await page.locator('meta[name="google-site-verification"]').count()).toBe(site.googleSiteVerification ? 1 : 0);
  });
});
