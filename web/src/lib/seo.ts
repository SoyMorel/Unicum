// Lo que leen los buscadores y las IA: robots.txt, llms.txt y los datos estructurados (schema.org).
import type { Site } from './schema';

// Buscadores e IA que tienen permiso explícito para leer todo el sitio (así lo pueden recomendar).
export const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'Applebot-Extended', 'Meta-ExternalAgent', 'CCBot',
];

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
    'Marca argentina que estampa prendas y objetos a medida (remeras, buzos, camperas, musculosas, chombas, shorts, pantalones, gorras, almohadones, banderas, toallas, sábanas) para personas y empresas, con estampado DTF.',
    `No hay venta online: cada pedido se consulta por WhatsApp (https://wa.me/${site.whatsapp}).`,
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

// La marca, para Google y las IA: nombre, sitio, logo y contacto.
export function organizationJsonLd(site: Site, logo: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.brand,
    url: absoluteUrl(site.url, '/'),
    logo,
    description: 'Prendas y objetos estampados a medida para personas y empresas. Hecho en Argentina.',
    areaServed: 'AR',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: `+${site.whatsapp}`,
      contactType: 'customer service',
      availableLanguage: 'es',
    },
  };
}

// JSON para meter dentro de <script type="application/ld+json">: cada "<" va como su código de escape (el mismo JSON),
// así ningún texto (por ejemplo una respuesta de Preguntas con "</script>") puede cerrar la etiqueta.
export const jsonLdText = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');
