import { describe, it, expect, vi, afterEach } from 'vitest';
import { AI_CRAWLERS, absoluteUrl, llmsTxt, organizationJsonLd, productJsonLd, robotsTxt } from '../../src/lib/seo';
import { track } from '../../src/lib/analytics';
import { siteSchema } from '../../src/lib/schema';

const site = { brand: 'UNICUM', whatsapp: '5491131514981', whatsappGreeting: 'Hola Unicum!', url: 'https://unicum.com.ar', analyticsId: '', googleSiteVerification: '' };

describe('robots.txt', () => {
  it('deja entrar a todos los buscadores y a cada IA por su nombre, y avisa dónde está el mapa del sitio', () => {
    const txt = robotsTxt('https://unicum.com.ar');
    expect(txt).toMatch(/User-agent: \*\nAllow: \//);
    for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) {
      expect(AI_CRAWLERS).toContain(bot);
      expect(txt).toContain(`User-agent: ${bot}\nAllow: /`);
    }
    expect(txt).toContain('Sitemap: https://unicum.com.ar/sitemap-index.xml');
    expect(txt).not.toMatch(/Disallow: \/\s*$/m);
  });

  it('sin dominio cargado, no inventa la dirección del mapa del sitio', () => {
    expect(robotsTxt('')).not.toContain('Sitemap:');
  });
});

describe('absoluteUrl', () => {
  it('arma la dirección completa con el dominio, o la deja relativa si todavía no hay dominio', () => {
    expect(absoluteUrl('https://unicum.com.ar/', '/nosotros')).toBe('https://unicum.com.ar/nosotros');
    expect(absoluteUrl('', '/nosotros')).toBe('/nosotros');
  });
});

describe('llms.txt (resumen para las IA)', () => {
  const txt = llmsTxt({
    site,
    summary: 'Remeras y buzos de edición limitada.',
    pages: [{ title: 'Shop', path: '/', description: 'Todas las ediciones.' }],
    editions: [{ name: 'Edición Scaloneta', tagline: 'Elijo creer.' }],
    faq: [{ question: '¿Cuánto tarda mi pedido?', answer: 'Unos 7 días.' }],
  });
  it('sigue el formato llms.txt: título, resumen y secciones con links', () => {
    expect(txt.startsWith('# UNICUM\n\n> Remeras y buzos de edición limitada.')).toBe(true);
    expect(txt).toContain('- [Shop](https://unicum.com.ar/): Todas las ediciones.');
    expect(txt).toContain('Edición Scaloneta: Elijo creer.');
    expect(txt).toContain('### ¿Cuánto tarda mi pedido?\nUnos 7 días.');
    expect(txt).toContain('wa.me/5491131514981');
  });
});

describe('datos estructurados', () => {
  it('la marca: nombre, sitio, logo y contacto por WhatsApp', () => {
    const ld = organizationJsonLd(site, 'https://unicum.com.ar/og.png');
    expect(ld['@type']).toBe('Organization');
    expect(ld.name).toBe('UNICUM');
    expect(ld.url).toBe('https://unicum.com.ar/');
    expect(ld.contactPoint.telephone).toBe('+5491131514981');
  });

  it('un producto: muestra el precio solo si ya está cargado', () => {
    const base = { name: 'Edición Scaloneta N° 05', description: 'd', image: 'https://unicum.com.ar/a.webp', url: 'https://unicum.com.ar/p/scaloneta-05', brand: 'UNICUM' };
    expect(productJsonLd({ ...base, price: 0 })).not.toHaveProperty('offers');
    const ld = productJsonLd({ ...base, price: 30000 });
    expect(ld.offers).toMatchObject({ '@type': 'Offer', price: 30000, priceCurrency: 'ARS' });
  });
});

describe('site.json: datos de Google', () => {
  it('acepta los campos vacíos (todavía sin cargar) y valida el formato cuando están', () => {
    expect(siteSchema.parse({ brand: 'U', whatsapp: '5491131514981', whatsappGreeting: 'Hola' }).analyticsId).toBe('');
    expect(siteSchema.safeParse({ ...site, analyticsId: 'UA-123' }).success).toBe(false);
    expect(siteSchema.safeParse({ ...site, analyticsId: 'G-AB12CD34' }).success).toBe(true);
    expect(siteSchema.safeParse({ ...site, url: 'unicum.com.ar' }).success).toBe(false);
  });
});

describe('analytics', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('manda el evento a Google Analytics si está cargado, y no hace nada si no', () => {
    expect(() => track('add_to_cart', { item_name: 'x' })).not.toThrow();
    const gtag = vi.fn();
    vi.stubGlobal('window', { gtag });
    track('add_to_cart', { item_name: 'x' });
    expect(gtag).toHaveBeenCalledWith('event', 'add_to_cart', { item_name: 'x' });
  });
});
