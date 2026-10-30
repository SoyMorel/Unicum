import { describe, it, expect } from 'vitest';
import { findVersion, formatPrice, isSpecialSize, resolveVersions, startingPrice, versionPrice, versionSizes } from '../../src/lib/pricing';

const options = { sizeSets: { adulto: ['S', 'M', 'L', 'XL', 'XXL'], especial: ['6', '8', '10'], nino: ['4', '6', '8'] } };
const pricing = {
  canguro: {
    versions: [
      { id: 'clasico', label: 'Línea clásica', price: 30000, sizes: 'adulto' },
      { id: 'premium', label: 'Premium adulto', price: 40000, sizes: 'adulto', special: { sizes: 'especial', price: 53500 } },
      { id: 'premium-nino', label: 'Premium niño', price: 32000, sizes: 'nino' },
    ],
  },
};
const versions = resolveVersions(pricing, options, 'canguro');
const premium = versions[1];

describe('versiones de una prenda', () => {
  it('cada versión trae sus talles (los del grupo de options.json) y sus talles especiales', () => {
    expect(versions.map((v) => v.id)).toEqual(['clasico', 'premium', 'premium-nino']);
    expect(premium).toEqual({ id: 'premium', label: 'Premium adulto', price: 40000, sizes: ['S', 'M', 'L', 'XL', 'XXL'], special: { sizes: ['6', '8', '10'], price: 53500 } });
    expect(versionSizes(premium)).toEqual(['S', 'M', 'L', 'XL', 'XXL', '6', '8', '10']);
    expect(versionSizes(versions[2])).toEqual(['4', '6', '8']);
  });

  it('una prenda sin precios cargados no tiene versiones', () => {
    expect(resolveVersions(pricing, options, 'chaleco')).toEqual([]);
  });
});

describe('precio según versión y talle', () => {
  it('usa el precio de la versión, y el de talle especial si el talle es especial', () => {
    expect(versionPrice(premium, 'M')).toBe(40000);
    expect(versionPrice(premium, '8')).toBe(53500);
    expect(isSpecialSize(premium, '8')).toBe(true);
    expect(isSpecialSize(versions[2], '8')).toBe(false); // en niño, el 8 es un talle común
    expect(versionPrice(versions[2], '8')).toBe(32000);
  });

  it('el "desde" de una prenda es su versión más barata', () => {
    expect(startingPrice(versions)).toBe(30000);
    expect(startingPrice([])).toBe(0);
  });
});

describe('findVersion', () => {
  it('encuentra la versión elegida; sin elegir (carritos viejos) usa la primera; una que ya no existe, ninguna', () => {
    expect(findVersion(versions, 'premium')?.id).toBe('premium');
    expect(findVersion(versions, undefined)?.id).toBe('clasico');
    expect(findVersion(versions, 'borrada')).toBeUndefined();
  });
});

describe('formatPrice', () => {
  it('formatea con punto de miles', () => {
    expect(formatPrice(30000)).toBe('$30.000');
    expect(formatPrice(1234567)).toBe('$1.234.567');
    expect(formatPrice(900)).toBe('$900');
  });
  it('0 o menos es precio provisorio', () => {
    expect(formatPrice(0)).toBe('$ —');
  });
});
