import { describe, it, expect } from 'vitest';
import { buildCustomLine, customizableGarments, startingPrice, MAX_NOTES } from '../../src/lib/custom';
import type { Options } from '../../src/lib/schema';

const options = {
  garments: [
    { id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro', 'blanco'], defaultSizes: ['S', 'M'], customizable: true },
    { id: 'pantalon', label: 'Jogger', plural: 'Joggers', defaultColors: ['negro'], defaultSizes: ['M'], customizable: false },
    { id: 'buzo', label: 'Buzo', plural: 'Buzos', defaultColors: ['negro', 'gris'], defaultSizes: ['L'], customizable: true },
  ],
  colors: [{ id: 'negro', label: 'Negro', hex: '#000000' }, { id: 'blanco', label: 'Blanco', hex: '#ffffff' }, { id: 'gris', label: 'Gris', hex: '#555555' }],
  printZones: [{ id: 'frente', label: 'Frente' }, { id: 'espalda', label: 'Espalda' }, { id: 'pecho', label: 'Pecho chico' }],
} as Options;

describe('armador de diseño personalizado', () => {
  it('solo ofrece las prendas personalizables, en el orden de options.json', () => {
    expect(customizableGarments(options).map((g) => g.id)).toEqual(['remera', 'buzo']);
  });
  it('precio "desde" = precio base de la prenda (0 si no hay)', () => {
    expect(startingPrice({ buzo: { base: 45000 } }, 'buzo')).toBe(45000);
    expect(startingPrice({}, 'buzo')).toBe(0);
  });
  it('arma la línea del carrito con las zonas en el orden de options.json', () => {
    expect(buildCustomLine({ garment: 'buzo', color: 'negro', size: 'L', zones: ['espalda', 'frente'] }, options)).toEqual({
      kind: 'custom', garment: 'buzo', color: 'negro', size: 'L', zones: ['frente', 'espalda'], qty: 1,
    });
  });
  it('sin zona de estampa no hay línea', () => {
    expect(buildCustomLine({ garment: 'buzo', color: 'negro', size: 'L', zones: [] }, options)).toBeNull();
  });
  it('combinaciones imposibles o prendas no personalizables no generan línea', () => {
    expect(buildCustomLine({ garment: 'remera', color: 'gris', size: 'S', zones: ['frente'] }, options)).toBeNull();
    expect(buildCustomLine({ garment: 'remera', color: 'negro', size: 'XL', zones: ['frente'] }, options)).toBeNull();
    expect(buildCustomLine({ garment: 'pantalon', color: 'negro', size: 'M', zones: ['frente'] }, options)).toBeNull();
    expect(buildCustomLine({ garment: 'remera', color: 'negro', size: 'S', zones: ['manga'] }, options)).toBeNull();
  });
  it('las notas se recortan, se limitan y se omiten si quedan vacías', () => {
    const base = { garment: 'remera', color: 'negro', size: 'S', zones: ['pecho'] };
    expect(buildCustomLine({ ...base, notes: '  Letras "doradas" & ñ ⭐  ' }, options)?.notes).toBe('Letras "doradas" & ñ ⭐');
    expect(buildCustomLine({ ...base, notes: '   ' }, options)).not.toHaveProperty('notes');
    expect(buildCustomLine({ ...base, notes: 'x'.repeat(500) }, options)?.notes).toHaveLength(MAX_NOTES);
  });
});
