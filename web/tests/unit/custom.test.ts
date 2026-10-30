import { describe, it, expect } from 'vitest';
import { buildCustomLine, customizableGarments, MAX_NOTES } from '../../src/lib/custom';
import type { Options, Pricing } from '../../src/lib/schema';

const options = {
  garments: [
    { id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro', 'blanco'], customizable: true },
    { id: 'jogging', label: 'Jogging', plural: 'Joggings', defaultColors: ['negro'], customizable: false },
    { id: 'canguro', label: 'Canguro', plural: 'Canguros', defaultColors: ['negro', 'gris'], customizable: true },
  ],
  sizeSets: { adulto: ['S', 'M', 'L'], nino: ['8', '10'] },
  colors: [{ id: 'negro', label: 'Negro', hex: '#000000' }, { id: 'blanco', label: 'Blanco', hex: '#ffffff' }, { id: 'gris', label: 'Gris', hex: '#555555' }],
  printZones: [{ id: 'frente', label: 'Frente' }, { id: 'espalda', label: 'Espalda' }, { id: 'pecho', label: 'Pecho chico' }],
} as Options;
const pricing: Pricing = {
  remera: { versions: [{ id: 'premium', label: 'Premium adulto', price: 22000, sizes: 'adulto' }, { id: 'premium-nino', label: 'Premium niño', price: 15000, sizes: 'nino' }] },
  jogging: { versions: [{ id: 'adulto', label: 'Adulto', price: 36000, sizes: 'adulto' }] },
  canguro: { versions: [{ id: 'premium', label: 'Premium adulto', price: 40000, sizes: 'adulto' }] },
};

describe('armador de diseño personalizado', () => {
  it('solo ofrece las prendas personalizables, en el orden de options.json', () => {
    expect(customizableGarments(options).map((g) => g.id)).toEqual(['remera', 'canguro']);
  });
  it('arma la línea del carrito con la versión y las zonas en el orden de options.json', () => {
    expect(buildCustomLine({ garment: 'canguro', version: 'premium', color: 'negro', size: 'L', zones: ['espalda', 'frente'] }, options, pricing)).toEqual({
      kind: 'custom', garment: 'canguro', version: 'premium', color: 'negro', size: 'L', zones: ['frente', 'espalda'], qty: 1,
    });
  });
  it('sin zona de estampa no hay línea', () => {
    expect(buildCustomLine({ garment: 'canguro', version: 'premium', color: 'negro', size: 'L', zones: [] }, options, pricing)).toBeNull();
  });
  it('combinaciones imposibles o prendas no personalizables no generan línea', () => {
    expect(buildCustomLine({ garment: 'remera', version: 'premium', color: 'gris', size: 'S', zones: ['frente'] }, options, pricing)).toBeNull();
    expect(buildCustomLine({ garment: 'remera', version: 'premium', color: 'negro', size: '8', zones: ['frente'] }, options, pricing)).toBeNull();
    expect(buildCustomLine({ garment: 'remera', version: 'oversize', color: 'negro', size: 'S', zones: ['frente'] }, options, pricing)).toBeNull();
    expect(buildCustomLine({ garment: 'jogging', version: 'adulto', color: 'negro', size: 'M', zones: ['frente'] }, options, pricing)).toBeNull();
    expect(buildCustomLine({ garment: 'remera', version: 'premium', color: 'negro', size: 'S', zones: ['manga'] }, options, pricing)).toBeNull();
  });
  it('el talle se valida contra la versión elegida (niño tiene sus talles)', () => {
    expect(buildCustomLine({ garment: 'remera', version: 'premium-nino', color: 'negro', size: '8', zones: ['frente'] }, options, pricing)).not.toBeNull();
  });
  it('las notas se recortan, se limitan y se omiten si quedan vacías', () => {
    const base = { garment: 'remera', version: 'premium', color: 'negro', size: 'S', zones: ['pecho'] };
    expect(buildCustomLine({ ...base, notes: '  Letras "doradas" & ñ ⭐  ' }, options, pricing)?.notes).toBe('Letras "doradas" & ñ ⭐');
    expect(buildCustomLine({ ...base, notes: '   ' }, options, pricing)).not.toHaveProperty('notes');
    expect(buildCustomLine({ ...base, notes: 'x'.repeat(500) }, options, pricing)?.notes).toHaveLength(MAX_NOTES);
  });
});
