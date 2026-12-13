// /llms.txt: resumen del sitio para las IA (ChatGPT, Claude, Perplexity…), armado con los datos reales.
import type { APIRoute } from 'astro';
import { getCatalog } from '../lib/catalog';
import { parseFaq, visibleItems } from '../lib/faq';
import { llmsTxt } from '../lib/seo';
import faqData from '../content/faq.json';

export const GET: APIRoute = () => {
  const catalog = getCatalog();
  const text = llmsTxt({
    site: catalog.site,
    summary: 'UNICUM: prendas y objetos estampados a medida para personas y empresas. Diseño, exclusividad e identidad. Hecho en Argentina.',
    pages: [
      { title: 'Trabajos', path: '/', description: 'Todo lo que estampamos: remeras, buzos, camperas, musculosas, chombas, shorts, pantalones, gorras, almohadones, banderas, toallas, sábanas y pedidos para empresas, con galería de trabajos.' },
      { title: 'Destacados', path: '/destacados', description: 'Nuestros trabajos más importantes, uno por uno: para quién fue y qué hicimos.' },
      { title: 'Personalizá', path: '/personalizado', description: 'Diseños personalizados: traé tu idea y armá tu prenda (prenda, color, talle y zona de estampa).' },
      { title: 'Nosotros', path: '/nosotros', description: 'La historia de la marca y cómo estampamos en DTF.' },
      { title: 'Preguntas frecuentes', path: '/preguntas-frecuentes', description: 'Pedidos, pagos, entregas, cambios y diseños personalizados.' },
    ],
    faq: visibleItems(parseFaq(faqData), { includePending: false }),
  });
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
