import { describe, it, expect } from 'vitest';
import { PREVIEW_ZONES } from '../../src/lib/printZones';

const overlaps = ([ax, ay, aw, ah]: number[], [bx, by, bw, bh]: number[]) =>
  ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;

describe('zonas de estampa en la vista previa', () => {
  for (const [view, zones] of Object.entries(PREVIEW_ZONES)) {
    it(`no se superponen en la vista ${view}`, () => {
      const rects = Object.values(zones);
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) expect(overlaps(rects[i], rects[j])).toBe(false);
      }
    });
  }
  it('cada zona de options.json tiene lugar en alguna vista', () => {
    const all = Object.values(PREVIEW_ZONES).flatMap((z) => Object.keys(z));
    expect(all.sort()).toEqual(['espalda', 'frente', 'pecho']);
  });
});
