import { describe, it, expect } from 'vitest';
import { validateCatalog, type RawCatalog } from '../../src/lib/validate';

function base(): RawCatalog {
  return {
    editions: [{ slug: 'scaloneta', name: 'Edición Scaloneta', tagline: 't', description: 'd', order: 1 }],
    products: [{ id: 'scaloneta-05', edition: 'scaloneta', name: 'Dibu', garment: 'remera', images: ['scaloneta/5.png'] }],
    pricing: { remera: { base: 30000 } },
    options: {
      garments: [{ id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro'], defaultSizes: ['M'] }],
      colors: [{ id: 'negro', label: 'Negro', hex: '#0b0b0b' }],
      printZones: [{ id: 'frente', label: 'Frente' }],
    },
    site: { brand: 'UNICUM', whatsapp: '5491131514981', whatsappGreeting: 'Hola Unicum!' },
  };
}

function errorOf(fn: () => unknown): string {
  try { fn(); } catch (e) { return (e as Error).message; }
  return '';
}

describe('validateCatalog', () => {
  it('acepta datos correctos y aplica valores por defecto', () => {
    const c = validateCatalog(base());
    expect(c.products[0].visible).toBe(true);
    expect(c.products[0].draft).toBe(false);
    expect(c.editions[0].visible).toBe(true);
  });

  it('junta todos los errores en un solo mensaje', () => {
    const raw = base();
    raw.products = [
      { id: 'a', edition: 'no-existe', name: 'A', garment: 'remera', images: ['x.png'] },
      { id: 'a', edition: 'scaloneta', name: 'B', garment: 'buzo', images: ['y.png'] },
      { id: 'c', edition: 'scaloneta', name: '', garment: 'remera', images: ['z.png'] },
    ];
    const message = errorOf(() => validateCatalog(raw));
    expect(message).toContain('Datos del catálogo con errores');
    expect(message).toContain('edición "no-existe"');
    expect(message).toContain('id repetido "a"');
    expect(message).toContain('prenda "buzo"');
    expect(message).toContain('producto #2');
  });

  it('detecta colores, talles de variantes e imágenes que no existen', () => {
    const raw = base();
    raw.products = [{
      id: 'scaloneta-05', edition: 'scaloneta', name: 'Dibu', garment: 'remera', images: ['falta.png'],
      colors: ['fucsia'], variants: [{ color: 'negro', size: 'XXL', stock: 1 }],
    }];
    const message = errorOf(() => validateCatalog(raw, (p) => p !== 'falta.png'));
    expect(message).toContain('imagen "falta.png"');
    expect(message).toContain('color "fucsia"');
    expect(message).toContain('talle "XXL"');
  });

  it('exige precio para cada prenda usada', () => {
    const raw = base();
    raw.pricing = {};
    expect(() => validateCatalog(raw)).toThrow(/sin precio en pricing.json/);
  });
});
