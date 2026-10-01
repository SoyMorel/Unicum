import { z } from 'zod';

// Preguntas frecuentes (src/content/faq.json). pending: todavía falta la respuesta del dueño; esas se ven solo
// en modo local (con un aviso) y nunca en el sitio publicado.
const itemSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1),
  question: z.string().min(1),
  // Párrafos separados por una línea en blanco.
  answer: z.string().min(1),
  pending: z.boolean().default(false),
});
const faqSchema = z.object({
  categories: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(1),
  items: z.array(itemSchema).min(1),
});

export type Faq = z.output<typeof faqSchema>;
export type FaqItem = Faq['items'][number];

// Valida el archivo. Si algo está mal cargado, el build se frena con la lista de errores.
export function parseFaq(raw: unknown): Faq {
  const issues: string[] = [];
  const result = faqSchema.safeParse(raw);
  if (!result.success) {
    issues.push(...result.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`));
  }
  // Las reglas entre preguntas se revisan aunque haya errores de forma (así salen todos juntos).
  const r = raw as { categories?: { id?: unknown }[]; items?: { id?: unknown; category?: unknown }[] };
  const categories = new Set((r.categories ?? []).map((c) => c.id));
  const seen = new Set<unknown>();
  for (const item of r.items ?? []) {
    if (seen.has(item.id)) issues.push(`id "${String(item.id)}" repetido`);
    seen.add(item.id);
    if (!categories.has(item.category)) issues.push(`${String(item.id)}: la categoría "${String(item.category)}" no existe`);
  }
  if (issues.length || !result.success) throw new Error(`Preguntas frecuentes con errores (src/content/faq.json):\n- ${issues.join('\n- ')}`);
  return result.data;
}

export function visibleItems(faq: Faq, { includePending }: { includePending: boolean }): FaqItem[] {
  return faq.items.filter((i) => includePending || !i.pending);
}

export { matchesQuery, normalize } from './faq-search';

// Datos estructurados para que Google pueda mostrar las preguntas en los resultados.
export function faqJsonLd(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.question,
      acceptedAnswer: { '@type': 'Answer', text: i.answer },
    })),
  };
}
