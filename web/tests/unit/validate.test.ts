import { describe, it, expect } from 'vitest';
import { validateCatalog, type RawCatalog } from '../../src/lib/validate';

function base(): RawCatalog {
  return {
    options: {
      garments: [{ id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro'] }],
      versions: { remera: [{ id: 'premium', label: 'Premium adulto', sizes: 'adulto' }] },
      sizeSets: { adulto: ['M'] },
      colors: [{ id: 'negro', label: 'Negro', hex: '#0b0b0b' }],
      printZones: [{ id: 'frente', label: 'Frente' }],
    },
    site: { brand: 'UNICUM', whatsapp: '5491131514981', whatsappGreeting: '¡Hola Unicum!' },
  };
}

function errorOf(fn: () => unknown): string {
  try { fn(); } catch (e) { return (e as Error).message; }
  return '';
}

describe('validateCatalog (opciones del armador y datos del sitio)', () => {
  it('acepta datos correctos y aplica valores por defecto', () => {
    const c = validateCatalog(base());
    expect(c.site.url).toBe('');
    expect(c.options.garments[0].customizable).toBe(false);
    expect(c).not.toHaveProperty('products');
    expect(c).not.toHaveProperty('pricing');
  });

  it('junta todos los errores en un solo mensaje', () => {
    const raw = base();
    raw.site = { brand: 'UNICUM', whatsapp: '11-3151', whatsappGreeting: 'Hola' };
    (raw.options as { colors: unknown }).colors = [{ id: 'negro', label: 'Negro', hex: 'negro' }];
    const message = errorOf(() => validateCatalog(raw));
    expect(message).toContain('Datos del sitio con errores');
    expect(message).toContain('site.json');
    expect(message).toContain('options.json');
  });

  it('frena si una versión usa un grupo de talles que no existe', () => {
    const raw = base();
    (raw.options as { versions: unknown }).versions = { remera: [{ id: 'premium', label: 'Premium adulto', sizes: 'adulto', specialSizes: 'gigante' }] };
    expect(errorOf(() => validateCatalog(raw))).toContain('options.json: remera / premium usa el grupo de talles "gigante"');
  });
});
