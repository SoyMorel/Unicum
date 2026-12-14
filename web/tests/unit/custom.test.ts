import { describe, it, expect } from 'vitest';
import { buildCustomDesign, customizableGarments, MAX_NOTES } from '../../src/lib/custom';
import type { Options } from '../../src/lib/schema';

const options = {
  garments: [
    { id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro', 'blanco'], customizable: true },
    { id: 'jogging', label: 'Jogging', plural: 'Joggings', defaultColors: ['negro'], customizable: false },
    { id: 'canguro', label: 'Canguro', plural: 'Canguros', defaultColors: ['negro', 'gris'], customizable: true },
    { id: 'gorra', label: 'Gorra', plural: 'Gorras', defaultColors: ['negro'], customizable: true, zones: ['frente', 'espalda'] },
  ],
  versions: {
    remera: [{ id: 'premium', label: 'Premium adulto', sizes: 'adulto' }, { id: 'premium-nino', label: 'Premium niño', sizes: 'nino' }],
    jogging: [{ id: 'adulto', label: 'Adulto', sizes: 'adulto' }],
    canguro: [{ id: 'premium', label: 'Premium adulto', sizes: 'adulto' }],
    gorra: [{ id: 'unica', label: 'Talle único', sizes: 'unico' }],
  },
  sizeSets: { adulto: ['S', 'M', 'L'], nino: ['8', '10'], unico: ['Único'] },
  colors: [{ id: 'negro', label: 'Negro', hex: '#000000' }, { id: 'blanco', label: 'Blanco', hex: '#ffffff' }, { id: 'gris', label: 'Gris', hex: '#555555' }],
  printZones: [{ id: 'frente', label: 'Frente' }, { id: 'espalda', label: 'Espalda' }, { id: 'pecho', label: 'Pecho chico' }],
} as Options;

describe('armador de diseño personalizado', () => {
  it('solo ofrece las prendas personalizables, en el orden de options.json', () => {
    expect(customizableGarments(options).map((g) => g.id)).toEqual(['remera', 'canguro', 'gorra']);
  });
  it('arma el diseño con la versión y las zonas en el orden de options.json', () => {
    expect(buildCustomDesign({ garment: 'canguro', version: 'premium', color: 'negro', size: 'L', zones: ['espalda', 'frente'] }, options)).toEqual({
      garment: 'canguro', version: 'premium', color: 'negro', size: 'L', zones: ['frente', 'espalda'],
    });
  });
  it('una prenda con zonas propias solo acepta esas (la gorra no tiene pecho chico)', () => {
    expect(buildCustomDesign({ garment: 'gorra', version: 'unica', color: 'negro', size: 'Único', zones: ['pecho'] }, options)).toBeNull();
    expect(buildCustomDesign({ garment: 'gorra', version: 'unica', color: 'negro', size: 'Único', zones: ['pecho', 'frente'] }, options)?.zones).toEqual(['frente']);
  });
  it('sin zona de estampa no hay diseño', () => {
    expect(buildCustomDesign({ garment: 'canguro', version: 'premium', color: 'negro', size: 'L', zones: [] }, options)).toBeNull();
  });
  it('combinaciones imposibles o prendas no personalizables no generan diseño', () => {
    expect(buildCustomDesign({ garment: 'remera', version: 'premium', color: 'gris', size: 'S', zones: ['frente'] }, options)).toBeNull();
    expect(buildCustomDesign({ garment: 'remera', version: 'premium', color: 'negro', size: '8', zones: ['frente'] }, options)).toBeNull();
    expect(buildCustomDesign({ garment: 'remera', version: 'oversize', color: 'negro', size: 'S', zones: ['frente'] }, options)).toBeNull();
    expect(buildCustomDesign({ garment: 'jogging', version: 'adulto', color: 'negro', size: 'M', zones: ['frente'] }, options)).toBeNull();
    expect(buildCustomDesign({ garment: 'remera', version: 'premium', color: 'negro', size: 'S', zones: ['manga'] }, options)).toBeNull();
  });
  it('el talle se valida contra la versión elegida (niño tiene sus talles)', () => {
    expect(buildCustomDesign({ garment: 'remera', version: 'premium-nino', color: 'negro', size: '8', zones: ['frente'] }, options)).not.toBeNull();
  });
  it('las notas se recortan, se limitan y se omiten si quedan vacías', () => {
    const base = { garment: 'remera', version: 'premium', color: 'negro', size: 'S', zones: ['pecho'] };
    expect(buildCustomDesign({ ...base, notes: '  Letras "doradas" & ñ ⭐  ' }, options)?.notes).toBe('Letras "doradas" & ñ ⭐');
    expect(buildCustomDesign({ ...base, notes: '   ' }, options)).not.toHaveProperty('notes');
    expect(buildCustomDesign({ ...base, notes: 'x'.repeat(500) }, options)?.notes).toHaveLength(MAX_NOTES);
  });
});
