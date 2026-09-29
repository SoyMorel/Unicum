import { describe, it, expect } from 'vitest';
import { resolveOptions, isAvailable, isColorAvailable, firstAvailable } from '../../src/lib/stock';
import type { Options } from '../../src/lib/schema';

const options = {
  garments: [{ id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro', 'blanco'], defaultSizes: ['S', 'M', 'L'] }],
  colors: [],
  printZones: [],
} as unknown as Options;

describe('resolveOptions', () => {
  it('usa los valores por defecto de la prenda', () => {
    expect(resolveOptions({ garment: 'remera' }, options)).toEqual({ colors: ['negro', 'blanco'], sizes: ['S', 'M', 'L'] });
  });
  it('los del producto ganan', () => {
    expect(resolveOptions({ garment: 'remera', colors: ['negro'], sizes: ['XL'] }, options)).toEqual({ colors: ['negro'], sizes: ['XL'] });
  });
  it('prenda desconocida devuelve listas vacías', () => {
    expect(resolveOptions({ garment: 'otra' }, options)).toEqual({ colors: [], sizes: [] });
  });
});

describe('stock', () => {
  const sinVariantes = {};
  const conVariantes = {
    variants: [
      { color: 'negro', size: 'M', stock: 3 },
      { color: 'negro', size: 'L', stock: 0 },
      { color: 'blanco', size: 'S', stock: 0 },
    ],
  };

  it('sin variantes todo está disponible', () => {
    expect(isAvailable(sinVariantes, 'negro', 'XL')).toBe(true);
  });
  it('con variantes solo lo que tiene stock', () => {
    expect(isAvailable(conVariantes, 'negro', 'M')).toBe(true);
    expect(isAvailable(conVariantes, 'negro', 'L')).toBe(false);
    expect(isAvailable(conVariantes, 'negro', 'S')).toBe(false); // no figura
  });
  it('un color sin talles disponibles no está disponible', () => {
    expect(isColorAvailable(conVariantes, 'blanco', ['S', 'M', 'L'])).toBe(false);
    expect(isColorAvailable(conVariantes, 'negro', ['S', 'M', 'L'])).toBe(true);
  });
  it('firstAvailable elige la primera combinación con stock', () => {
    expect(firstAvailable(conVariantes, ['blanco', 'negro'], ['S', 'M', 'L'])).toEqual({ color: 'negro', size: 'M' });
  });
  it('firstAvailable devuelve null si no hay stock en nada', () => {
    const agotado = { variants: [{ color: 'negro', size: 'M', stock: 0 }] };
    expect(firstAvailable(agotado, ['negro'], ['M'])).toBeNull();
  });
});
