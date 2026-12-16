import { describe, it, expect } from 'vitest';
import options from '../../src/data/options.json';
import { PRENDAS, siluetaSvg, zonasDe } from '../../src/lib/armador/prendas';
import { customizableGarments } from '../../src/lib/custom';
import type { Options } from '../../src/lib/schema';

const opts = options as unknown as Options;
const overlaps = ([ax, ay, aw, ah]: number[], [bx, by, bw, bh]: number[]) => ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;

describe('prendas del armador (bitácora 38)', () => {
  it('son las que pidió el dueño: la ropa, las gorras y los almohadones (bitácora 53: las banderas no)', () => {
    expect(customizableGarments(opts).map((g) => g.id)).toEqual(['remera', 'chomba', 'musculosa', 'buzo', 'campera', 'short', 'pantalon', 'gorra', 'almohadon']);
  });
  it('la ropa en negro; remeras, chombas y musculosas también en blanco (el almohadón, solo blanco)', () => {
    for (const g of customizableGarments(opts).filter((g) => g.id !== 'almohadon')) {
      expect(g.defaultColors).toEqual(['remera', 'chomba', 'musculosa'].includes(g.id) ? ['negro', 'blanco'] : ['negro']);
    }
  });
  it('cada prenda tiene su dibujo de frente y de espalda', () => {
    for (const g of customizableGarments(opts)) {
      expect(PRENDAS[g.id], g.id).toBeDefined();
      for (const v of ['front', 'back'] as const) expect(siluetaSvg(g.id, v, '#0b0b0b')).toMatch(/^<svg [^>]*viewBox="0 0 200 220"/);
    }
  });
  it('cada zona que se puede elegir tiene su lugar en el dibujo, y no se pisan', () => {
    for (const g of customizableGarments(opts)) {
      const zonas = zonasDe(g, opts).map((z) => z.id);
      expect(zonas.length, g.id).toBeGreaterThan(0);
      for (const z of zonas) expect(PRENDAS[g.id].zonas.front[z] ?? PRENDAS[g.id].zonas.back[z], `${g.id} ${z}`).toBeDefined();
      for (const v of ['front', 'back'] as const) {
        const rects = Object.values(PRENDAS[g.id].zonas[v]);
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) expect(overlaps(rects[i], rects[j]), `${g.id} ${v}`).toBe(false);
      }
    }
  });
  it('la gorra lleva una sola estampa, adelante (bitácora 51: pedido del dueño)', () => {
    expect(zonasDe(opts.garments.find((g) => g.id === 'gorra')!, opts).map((z) => z.id)).toEqual(['frente']);
  });
  it('el short, el pantalón y el almohadón llevan una sola estampa, adelante, y no tienen espalda (bitácora 53)', () => {
    for (const id of ['short', 'pantalon', 'almohadon']) {
      expect(zonasDe(opts.garments.find((g) => g.id === id)!, opts).map((z) => z.id), id).toEqual(['frente']);
      expect(Object.keys(PRENDAS[id].zonas.back), id).toEqual([]);
    }
  });
  it('el almohadón es blanco y de una sola medida (no se elige talle)', () => {
    expect(opts.garments.find((g) => g.id === 'almohadon')!.defaultColors).toEqual(['blanco']);
    expect(opts.versions.almohadon.map((v) => opts.sizeSets[v.sizes])).toEqual([['Único']]);
  });
  it('el color de la prenda sale de options.json y no se puede meter nada raro en el dibujo', () => {
    expect(siluetaSvg('remera', 'front', '#f4f4f4')).toContain('fill="#f4f4f4"');
    expect(() => siluetaSvg('remera', 'front', '"><script>')).toThrow();
  });
});
