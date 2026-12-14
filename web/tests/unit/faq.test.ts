import { describe, it, expect } from 'vitest';
import { faqJsonLd, matchesQuery, parseFaq, visibleItems } from '../../src/lib/faq';
import faqData from '../../src/content/faq.json';

const raw = () => ({
  categories: [{ id: 'pedidos', label: 'Pedidos' }, { id: 'pagos', label: 'Pagos y entregas' }],
  items: [
    { id: 'tiempo', category: 'pedidos', question: '¿Cuánto tarda mi pedido?', answer: 'Unos 7 días.' },
    { id: 'envios', category: 'pagos', question: '¿Hacen envíos?', answer: 'Por ahora, retiro en persona.', pending: true },
  ],
});

function errorOf(fn: () => unknown): string {
  try { fn(); } catch (e) { return (e as Error).message; }
  return '';
}

describe('parseFaq', () => {
  it('acepta datos correctos y marca como respondidas las que no dicen pending', () => {
    const faq = parseFaq(raw());
    expect(faq.items[0].pending).toBe(false);
    expect(faq.items[1].pending).toBe(true);
  });

  it('junta los errores: categoría inexistente, id repetido y texto vacío', () => {
    const r = raw();
    r.items.push({ id: 'tiempo', category: 'no-existe', question: '', answer: 'x' });
    const message = errorOf(() => parseFaq(r));
    expect(message).toContain('Preguntas frecuentes con errores');
    expect(message).toContain('id "tiempo" repetido');
    expect(message).toContain('categoría "no-existe"');
    expect(message).toContain('items.2.question');
  });

  it('el archivo real de preguntas es válido y tiene entre 8 y 18 (bitácora 40: 16)', () => {
    const faq = parseFaq(faqData);
    expect(faq.items.length).toBeGreaterThanOrEqual(8);
    expect(faq.items.length).toBeLessThanOrEqual(18);
  });
});

describe('visibleItems', () => {
  it('en el sitio publicado no muestra las que faltan responder; en modo local, sí', () => {
    const faq = parseFaq(raw());
    expect(visibleItems(faq, { includePending: false }).map((i) => i.id)).toEqual(['tiempo']);
    expect(visibleItems(faq, { includePending: true }).map((i) => i.id)).toEqual(['tiempo', 'envios']);
  });
});

describe('matchesQuery', () => {
  const item = parseFaq(raw()).items[1];
  it('busca en la pregunta y la respuesta, sin importar tildes ni mayúsculas', () => {
    expect(matchesQuery(item, 'ENVIOS')).toBe(true);
    expect(matchesQuery(item, 'retiro persona')).toBe(true);
    expect(matchesQuery(item, '  ')).toBe(true);
    expect(matchesQuery(item, 'tarjeta')).toBe(false);
  });
});

describe('faqJsonLd', () => {
  it('arma los datos para Google (FAQPage) con las preguntas visibles', () => {
    const faq = parseFaq(raw());
    const ld = faqJsonLd(visibleItems(faq, { includePending: false }));
    expect(ld['@type']).toBe('FAQPage');
    expect(ld.mainEntity).toEqual([
      { '@type': 'Question', name: '¿Cuánto tarda mi pedido?', acceptedAnswer: { '@type': 'Answer', text: 'Unos 7 días.' } },
    ]);
  });
});
