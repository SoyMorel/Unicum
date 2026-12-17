import { describe, it, expect, vi, afterEach } from 'vitest';
import { AI_CRAWLERS, absoluteUrl, breadcrumbJsonLd, llmsTxt, organizationJsonLd, robotsTxt, rutaLimpia } from '../../src/lib/seo';
import { track } from '../../src/lib/analytics';
import { siteSchema } from '../../src/lib/schema';

const site = { brand: 'UNICUM', whatsapp: '5491131514981', whatsappGreeting: '¡Hola Unicum!', url: 'https://unicum.com.ar', analyticsId: '', googleSiteVerification: '', instagram: '' };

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
    summary: 'Prendas y objetos estampados a medida.',
    pages: [{ title: 'Trabajos', path: '/', description: 'Lo que hacemos.' }],
    faq: [{ question: '¿Cuánto tarda mi pedido?', answer: 'Unos 7 días.' }],
  });
  it('sigue el formato llms.txt: título, resumen y secciones con links', () => {
    expect(txt.startsWith('# UNICUM\n\n> Prendas y objetos estampados a medida.')).toBe(true);
    expect(txt).toContain('- [Trabajos](https://unicum.com.ar/): Lo que hacemos.');
    expect(txt).toContain('### ¿Cuánto tarda mi pedido?\nUnos 7 días.');
    expect(txt).toContain('wa.me/5491131514981');
  });
  it('ya no habla de tienda, carrito ni ediciones', () => {
    expect(txt).not.toMatch(/carrito|Tienda|## Ediciones/);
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

// Revisión final (bitácora 21): los datos para Google van dentro de <script>. Un "</script>" en un texto (por ejemplo,
// una respuesta de Preguntas frecuentes) cortaría la etiqueta y el resto se leería como HTML.
describe('datos para Google (JSON-LD)', () => {
  it('un "<" en un texto no puede cerrar la etiqueta', async () => {
    const { jsonLdText } = await import('../../src/lib/seo');
    const out = jsonLdText({ text: 'Hola </script><script>alert(1)</script>' });
    expect(out).not.toContain('<');
    expect(JSON.parse(out)).toEqual({ text: 'Hola </script><script>alert(1)</script>' });
  });
});

// Bitácora 61: una sola dirección por página (sin .html ni barra al final) y datos para que Google y las IA ubiquen
// la marca: dónde está, qué hace y sus migas de pan.
describe('direcciones y datos de la marca', () => {
  it('la dirección de cada página queda limpia', () => {
    expect(rutaLimpia('/index.html')).toBe('/');
    expect(rutaLimpia('/')).toBe('/');
    expect(rutaLimpia('/destacados.html')).toBe('/destacados');
    expect(rutaLimpia('/destacados/')).toBe('/destacados');
    expect(rutaLimpia('/preguntas-frecuentes')).toBe('/preguntas-frecuentes');
  });

  it('la marca dice dónde está, qué estampa y su Instagram', () => {
    const org = organizationJsonLd({ ...site, instagram: 'unicum.merch' }, 'https://unicum.com.ar/og.png');
    expect(org.address).toMatchObject({ addressLocality: 'Villa Crespo', addressCountry: 'AR' });
    expect(org.sameAs).toEqual(['https://www.instagram.com/unicum.merch/']);
    expect(org.makesOffer.map((o) => o.itemOffered.name)).toContain('Estampado de remeras a medida');
    expect(organizationJsonLd(site, '').sameAs).toBeUndefined();
  });

  it('las migas de pan van de Trabajos a la página', () => {
    const b = breadcrumbJsonLd(site, 'Destacados', '/destacados');
    expect(b.itemListElement.map((i) => i.item)).toEqual(['https://unicum.com.ar/', 'https://unicum.com.ar/destacados']);
  });
});
