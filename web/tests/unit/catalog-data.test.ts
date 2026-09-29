import { describe, it, expect } from 'vitest';
import { getCatalog, visibleEditions, productsOf, garmentsInUse } from '../../src/lib/catalog';

describe('datos reales del catálogo', () => {
  it('validan sin errores', () => {
    expect(() => getCatalog()).not.toThrow();
  });
  it('las 5 ediciones tienen productos visibles', () => {
    const c = getCatalog();
    const editions = visibleEditions(c);
    expect(editions.map((e) => e.slug)).toEqual(['scaloneta', 'eterno', 'bohemia', 'mini', 'padres']);
    for (const e of editions) expect(productsOf(c, e.slug).length).toBeGreaterThan(0);
  });
  it('las 62 fotos están cargadas', () => {
    expect(getCatalog().products).toHaveLength(62);
  });
  it('hay más de un tipo de prenda para filtrar', () => {
    expect(garmentsInUse(getCatalog()).length).toBeGreaterThan(1);
  });
});
