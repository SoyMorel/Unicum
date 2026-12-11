import { describe, it, expect } from 'vitest';
import { coverRect, frameForProgress, loadOrder, nearestLoaded, pickSet } from '../../src/lib/motion/frameSequence';

describe('secuencia de cuadros: qué cuadro va en cada momento del scroll', () => {
  it('convierte el avance (0 a 1) en un cuadro, sin salirse de los límites', () => {
    expect(frameForProgress(0, 60)).toBe(0);
    expect(frameForProgress(1, 60)).toBe(59);
    expect(frameForProgress(1.4, 60)).toBe(59);
    expect(frameForProgress(-1, 60)).toBe(0);
    expect(frameForProgress(0.5, 60)).toBe(30);
    expect(frameForProgress(Number.NaN, 60)).toBe(0);
  });
});

describe('red lenta: siempre hay algo para dibujar', () => {
  it('si el cuadro pedido no bajó todavía, usa el cargado más cercano', () => {
    expect(nearestLoaded(30, new Set([0, 59]))).toBe(59);
    expect(nearestLoaded(10, new Set([0, 59]))).toBe(0);
    expect(nearestLoaded(30, new Set([30]))).toBe(30);
  });
  it('en un empate elige el anterior', () => {
    expect(nearestLoaded(5, new Set([4, 6]))).toBe(4);
  });
  it('sin ningún cuadro cargado devuelve null', () => {
    expect(nearestLoaded(5, new Set())).toBeNull();
  });
  it('pide primero el primero, el último y después mitades, sin repetir ninguno', () => {
    const order = loadOrder(9);
    expect(order.slice(0, 3)).toEqual([0, 8, 4]);
    expect(new Set(order).size).toBe(9);
    expect([...order].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('girar el celular: el cuadro cubre la pantalla sin deformarse', () => {
  it('un cuadro horizontal en una pantalla vertical se recorta a los costados', () => {
    const r = coverRect(1280, 720, 375, 812);
    expect(r.h).toBeCloseTo(812);
    expect(r.w / r.h).toBeCloseTo(1280 / 720);
    expect(r.x).toBeLessThan(0);
    expect(r.x + r.w).toBeGreaterThan(375);
    expect(r.x + r.w / 2).toBeCloseTo(375 / 2);
  });
  it('un cuadro vertical en una pantalla horizontal se recorta arriba y abajo', () => {
    const r = coverRect(720, 1280, 1440, 900);
    expect(r.w).toBeCloseTo(1440);
    expect(r.y).toBeLessThan(0);
    expect(r.y + r.h / 2).toBeCloseTo(450);
  });
});

describe('qué juego de cuadros se usa', () => {
  it('celular por debajo de 768 px de ancho, compu desde 768', () => {
    expect(pickSet(767)).toBe('mobile');
    expect(pickSet(768)).toBe('desktop');
  });
});
