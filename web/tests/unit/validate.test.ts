import { describe, it, expect } from 'vitest';
import { validateCatalog, type RawCatalog } from '../../src/lib/validate';

function base(): RawCatalog {
  return {
    editions: [{ slug: 'scaloneta', name: 'Edición Scaloneta', tagline: 't', description: 'd', order: 1 }],
    products: [{ id: 'scaloneta-05', edition: 'scaloneta', name: 'Dibu', garment: 'remera', images: ['scaloneta/5.png'] }],
    pricing: { remera: { versions: [{ id: 'premium', label: 'Premium adulto', price: 22000, sizes: 'adulto' }] } },
    options: {
      garments: [{ id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro'] }],
      versions: { remera: [{ id: 'premium', label: 'Premium adulto', sizes: 'adulto' }] },
      sizeSets: { adulto: ['M'] },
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

  it('el nombre del producto es opcional', () => {
    const raw = base();
    raw.products = [{ id: 'scaloneta-05', edition: 'scaloneta', garment: 'remera', images: ['scaloneta/5.png'] }];
    expect(() => validateCatalog(raw)).not.toThrow();
  });

  it('dos productos no pueden tener el mismo código', () => {
    const raw = base();
    raw.editions.push({ slug: 'scalonetita', name: 'Edición Scalonetita', tagline: 't', description: 'd', order: 2 });
    raw.products = [
      { id: 'scaloneta-05', edition: 'scaloneta', garment: 'remera', images: ['a.png'] },
      { id: 'scalonetita-05', edition: 'scalonetita', garment: 'remera', images: ['b.png'] },
    ];
    expect(errorOf(() => validateCatalog(raw))).toContain('código repetido "SCA-05"');
  });

  it('cada versión tiene que usar un grupo de talles que exista en options.json', () => {
    const raw = base();
    raw.pricing = { remera: { versions: [{ id: 'premium', label: 'Premium', price: 22000, sizes: 'gigante', special: { sizes: 'otro', price: 1 } }] } };
    const message = errorOf(() => validateCatalog(raw));
    expect(message).toContain('grupo de talles "gigante"');
    expect(message).toContain('grupo de talles "otro"');
  });

  it('exige precio para cada prenda usada', () => {
    const raw = base();
    raw.pricing = {};
    expect(() => validateCatalog(raw)).toThrow(/sin precio en pricing.json/);
  });

  it('frena si una versión de options.json usa un grupo de talles que no existe', () => {
    const raw = base();
    (raw.options as { versions: unknown }).versions = { remera: [{ id: 'premium', label: 'Premium adulto', sizes: 'adulto', specialSizes: 'gigante' }] };
    expect(errorOf(() => validateCatalog(raw))).toContain('options.json: remera / premium usa el grupo de talles "gigante"');
  });
});
