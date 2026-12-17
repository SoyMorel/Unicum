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

  test('llms.txt resume la marca y las páginas para las IA, sin tienda', async ({ request }) => {
    const txt = await (await request.get('/llms.txt')).text();
    expect(txt.startsWith('# UNICUM')).toBe(true);
    expect(txt).toContain('/personalizado');
    expect(txt).toContain('[Trabajos]');
    expect(txt).not.toMatch(/## Ediciones|carrito/);
    expect(txt).toContain('## Preguntas frecuentes');
  });

  test('la imagen para compartir es un PNG de 1200 × 630', async ({ request }) => {
    const res = await request.get('/og.png');
    expect(res.headers()['content-type']).toContain('image/png');
    const png = await res.body();
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });

  test('Trabajos tiene vista previa para compartir y los datos de la marca', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /UNICUM/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    await expect(page).toHaveTitle('UNICUM · Remeras, buzos y ropa estampada a medida en CABA');
    const types = (await jsonLd(page)).map((d) => d['@type']);
    expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite']));
    expect(types).not.toContain('Product');
  });

  // Bitácora 61: cada página con su título y descripción propios, su dirección oficial sin barra ni .html, y lista
  // para Google; la de error no va a Google.
  test('cada página tiene título, descripción y dirección propios, y un solo título principal', async ({ page }) => {
    const vistos = new Set<string>();
    for (const url of ['/', '/destacados', '/personalizado', '/nosotros', '/preguntas-frecuentes']) {
      await prepare(page);
      await page.goto(url);
      const titulo = await page.title();
      const desc = (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
      expect(titulo.length, `${url}: título`).toBeLessThanOrEqual(65);
      expect(desc.length, `${url}: descripción`).toBeGreaterThan(100);
      expect(desc.length, `${url}: descripción`).toBeLessThanOrEqual(165);
      expect(vistos.has(titulo) || vistos.has(desc), `${url}: repetido`).toBe(false);
      vistos.add(titulo).add(desc);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new URL(url, site.url).href.replace(/\/$/, url === '/' ? '/' : ''));
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/);
      await expect(page.locator('h1')).toHaveCount(1);
      if (url !== '/') expect((await jsonLd(page)).map((d) => d['@type'])).toContain('BreadcrumbList');
    }
    await page.goto('/no-existe');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test('el mapa del sitio usa las mismas direcciones que los links (sin barra al final)', async ({ request }) => {
    const xml = await (await request.get('/sitemap-0.xml')).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(locs.sort()).toEqual(['/', '/destacados', '/nosotros', '/personalizado', '/preguntas-frecuentes']);
  });

  test('las páginas de producto ya no existen en el sitio (Netlify las redirige con public/_redirects)', async ({ request }) => {
    const res = await request.get('/p/scaloneta-05', { maxRedirects: 0 });
    expect(res.status()).toBe(404);
  });

  // Bitácora 68: el script de Google se baja solo si la persona aceptó las cookies (antes de eso, nada va a Google).
  test('Analytics: se carga solo si hay código en site.json y la persona aceptó, después de que la página abrió', async ({ page }) => {
    await page.addInitScript(() => { try { localStorage.setItem('unicum:cookies', 'si'); } catch { /* */ } });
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
