import { describe, it, expect } from 'vitest';
import { unitPrice, formatPrice } from '../../src/lib/pricing';

const remera = { base: 30000, special: { XXL: 34000 } };

describe('unitPrice', () => {
  it('usa el precio base de la prenda', () => {
    expect(unitPrice(remera, 'M')).toBe(30000);
  });
  it('usa el precio especial del talle', () => {
    expect(unitPrice(remera, 'XXL')).toBe(34000);
  });
  it('el precio propio del producto gana', () => {
    expect(unitPrice(remera, 'XXL', 50000)).toBe(50000);
  });
  it('sin lista de precios devuelve 0', () => {
    expect(unitPrice(undefined, 'M')).toBe(0);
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
