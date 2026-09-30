import { describe, it, expect } from 'vitest';
import { buildCustomOrder, customizableGarments, startingPrice, MAX_NOTES } from '../../src/lib/custom';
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
const now = new Date('2026-09-30T12:00:00Z');

describe('armador de diseño personalizado', () => {
  it('solo ofrece las prendas personalizables, en el orden de options.json', () => {
    expect(customizableGarments(options).map((g) => g.id)).toEqual(['remera', 'buzo']);
  });
  it('precio "desde" = precio base de la prenda (0 si no hay)', () => {
    expect(startingPrice({ buzo: { base: 45000 } }, 'buzo')).toBe(45000);
    expect(startingPrice({}, 'buzo')).toBe(0);
  });
  it('arma el pedido con etiquetas y las zonas en el orden de options.json', () => {
    expect(buildCustomOrder({ garment: 'buzo', color: 'negro', size: 'L', zones: ['espalda', 'frente'] }, options, now)).toEqual({
      kind: 'custom', createdAt: '2026-09-30T12:00:00.000Z', garment: 'Buzo', color: 'Negro', size: 'L', zones: ['Frente', 'Espalda'],
    });
  });
  it('sin zona de estampa no hay pedido', () => {
    expect(buildCustomOrder({ garment: 'buzo', color: 'negro', size: 'L', zones: [] }, options, now)).toBeNull();
  });
  it('combinaciones imposibles o prendas no personalizables no generan pedido', () => {
    expect(buildCustomOrder({ garment: 'remera', color: 'gris', size: 'S', zones: ['frente'] }, options, now)).toBeNull();
    expect(buildCustomOrder({ garment: 'remera', color: 'negro', size: 'XL', zones: ['frente'] }, options, now)).toBeNull();
    expect(buildCustomOrder({ garment: 'pantalon', color: 'negro', size: 'M', zones: ['frente'] }, options, now)).toBeNull();
    expect(buildCustomOrder({ garment: 'remera', color: 'negro', size: 'S', zones: ['manga'] }, options, now)).toBeNull();
  });
  it('las notas se recortan, se limitan y se omiten si quedan vacías', () => {
    const base = { garment: 'remera', color: 'negro', size: 'S', zones: ['pecho'] };
    expect(buildCustomOrder({ ...base, notes: '  Letras "doradas" & ñ ⭐  ' }, options, now)?.notes).toBe('Letras "doradas" & ñ ⭐');
    expect(buildCustomOrder({ ...base, notes: '   ' }, options, now)).not.toHaveProperty('notes');
    expect(buildCustomOrder({ ...base, notes: 'x'.repeat(500) }, options, now)?.notes).toHaveLength(MAX_NOTES);
  });
});
