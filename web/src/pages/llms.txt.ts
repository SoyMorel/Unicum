// /llms.txt: resumen del sitio para las IA (ChatGPT, Claude, Perplexity…), armado con los datos reales.
import type { APIRoute } from 'astro';
import { getCatalog, visibleEditions } from '../lib/catalog';
import { parseFaq, visibleItems } from '../lib/faq';
import { llmsTxt } from '../lib/seo';
import faqData from '../content/faq.json';

export const GET: APIRoute = () => {
  const catalog = getCatalog();
  const text = llmsTxt({
    site: catalog.site,
    summary: 'UNICUM: remeras y buzos de edición limitada, diseño, exclusividad e identidad. Hecho en Argentina.',
    pages: [
      { title: 'Shop', path: '/', description: 'Todas las ediciones y prendas, con filtros por tipo de prenda.' },
      { title: 'Personalizá', path: '/personalizado', description: 'Diseños personalizados: traé tu idea y armá tu prenda (prenda, color, talle y zona de estampa).' },
      { title: 'Nosotros', path: '/nosotros', description: 'La historia de la marca y cómo estampamos en DTF.' },
      { title: 'Preguntas frecuentes', path: '/preguntas-frecuentes', description: 'Pedidos, pagos, entregas, cambios y diseños personalizados.' },
    ],
    editions: visibleEditions(catalog).map((e) => ({ name: e.name, tagline: e.tagline })),
    faq: visibleItems(parseFaq(faqData), { includePending: false }),
  });
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
