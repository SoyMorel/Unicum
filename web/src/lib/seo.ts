// Lo que leen los buscadores y las IA: robots.txt, llms.txt y los datos estructurados (schema.org).
import type { Site } from './schema';

// Buscadores e IA que tienen permiso explícito para leer todo el sitio (así lo pueden recomendar).
export const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot-Extended', 'Meta-ExternalAgent', 'CCBot',
];

// La dirección limpia de una página, como la ve la gente: "/destacados.html", "/destacados/" o "/destacados" →
// "/destacados"; "/index.html" → "/". (Al construir con format 'file' Astro la da con .html; bitácora 61.)
export const rutaLimpia = (pathname: string): string =>
  pathname.replace(/(\/index)?\.html$/, '').replace(/\/$/, '') || '/';

// "/nosotros" → "https://unicum.com.ar/nosotros" (o queda relativa si todavía no hay dominio).
export function absoluteUrl(siteUrl: string, path: string): string {
  return siteUrl ? new URL(path, siteUrl).href : path;
}

export function robotsTxt(siteUrl: string): string {
  const lines = ['User-agent: *', 'Allow: /', '', '# IA: pueden leer y recomendar todo el sitio.'];
  for (const bot of AI_CRAWLERS) lines.push(`User-agent: ${bot}`, 'Allow: /', '');
  if (siteUrl) lines.push(`Sitemap: ${absoluteUrl(siteUrl, '/sitemap-index.xml')}`);
  return lines.join('\n').trimEnd() + '\n';
}

type LlmsInput = {
  site: Site;
  summary: string;
  pages: { title: string; path: string; description: string }[];
  faq: { question: string; answer: string }[];
};

// Resumen del sitio en el formato llms.txt (https://llmstxt.org): lo que una IA necesita para hablar de la marca.
export function llmsTxt({ site, summary, pages, faq }: LlmsInput): string {
  const out = [`# ${site.brand}`, '', `> ${summary}`, ''];
  out.push(
    'Marca argentina que estampa prendas y objetos a medida (remeras, buzos, camperas, musculosas, chombas, shorts, pantalones, gorras, almohadones y banderas) para personas y empresas, con estampado DTF.',
    `No hay venta online: cada pedido se consulta por WhatsApp (https://wa.me/${site.whatsapp}).`,
    '',
    '## Datos clave',
    '- Dónde: Villa Crespo, Ciudad Autónoma de Buenos Aires (Argentina), a unas cuadras del Movistar Arena. Se retira ahí; también hay envíos (a cargo del cliente).',
    '- Cómo se pide: por WhatsApp, o armando la prenda en la página Personalizá. Antes de hacerla, UNICUM manda gratis una imagen de cómo queda.',
    '- Tiempo: 7 días como máximo desde la seña.',
    '- Pago: una parte para arrancar y el resto al retirar. Transferencia, Mercado Pago o efectivo.',
    '- Para quién: personas, regalos, clubes, bandas, grupos scout, colegios, docentes, negocios y empresas. Sin mínimo de unidades.',
    ...(site.instagram ? [`- Instagram: https://www.instagram.com/${site.instagram}/`] : []),
    '',
    '## Páginas',
    ...pages.map((p) => `- [${p.title}](${absoluteUrl(site.url, p.path)}): ${p.description}`),
  );
  if (faq.length) {
    out.push('', '## Preguntas frecuentes');
    for (const q of faq) out.push('', `### ${q.question}`, q.answer);
  }
  return out.join('\n') + '\n';
}

// La marca, para Google y las IA: nombre, sitio, logo, contacto, dónde está y qué hace (bitácora 61). Solo datos que
// dio el dueño: retiro en Villa Crespo (sin dirección exacta), pedidos por WhatsApp, estampado DTF.
export const PRENDAS = ['remeras', 'buzos', 'camperas', 'musculosas', 'chombas', 'shorts', 'pantalones', 'gorras',
  'almohadones', 'banderas'];

export function organizationJsonLd(site: Site, logo: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.brand,
    url: absoluteUrl(site.url, '/'),
    logo,
    description: 'Marca de Villa Crespo (CABA) que estampa ropa y objetos a medida con tu diseño: remeras, buzos, '
      + 'camperas, chombas, gorras, almohadones y banderas, para personas, clubes y empresas. Hecho en Argentina.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Villa Crespo',
      addressRegion: 'Ciudad Autónoma de Buenos Aires',
      addressCountry: 'AR',
    },
    areaServed: [
      { '@type': 'City', name: 'Ciudad Autónoma de Buenos Aires' },
      { '@type': 'Country', name: 'Argentina' },
    ],
    knowsAbout: ['estampado DTF', 'ropa personalizada', 'remeras personalizadas', 'uniformes para empresas',
      'merchandising para bandas y clubes', ...PRENDAS.map((p) => `${p} estampados`)],
    makesOffer: PRENDAS.map((p) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: `Estampado de ${p} a medida` },
    })),
    ...(site.instagram ? { sameAs: [`https://www.instagram.com/${site.instagram}/`] } : {}),
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: `+${site.whatsapp}`,
      contactType: 'customer service',
      availableLanguage: 'es',
    },
  };
}

// Migas de pan de una página interna: Trabajos (inicio) > la página.
export function breadcrumbJsonLd(site: Site, nombre: string, path: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Trabajos', item: absoluteUrl(site.url, '/') },
      { '@type': 'ListItem', position: 2, name: nombre, item: absoluteUrl(site.url, path) },
    ],
  };
}

// JSON para meter dentro de <script type="application/ld+json">: cada "<" va como su código de escape (el mismo JSON),
// así ningún texto (por ejemplo una respuesta de Preguntas con "</script>") puede cerrar la etiqueta.
export const jsonLdText = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');
