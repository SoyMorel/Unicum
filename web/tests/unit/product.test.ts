import { describe, it, expect } from 'vitest';
import { productCode, productModel, productPath } from '../../src/lib/product';

describe('identificación de productos', () => {
  it('el número de modelo sale del id', () => {
    expect(productModel('scaloneta-05')).toBe('05');
    expect(productModel('buzo-bebe-x-12')).toBe('12');
  });
  it('el código son las 3 primeras letras de la edición y el modelo', () => {
    expect(productCode({ id: 'scaloneta-05', edition: 'scaloneta' })).toBe('SCA-05');
    expect(productCode({ id: 'bohemia-08', edition: 'bohemia' })).toBe('BOH-08');
  });
  it('la página del producto usa el id (el código no se muestra al cliente)', () => {
    expect(productPath('scaloneta-05')).toBe('/p/scaloneta-05');
  });
});
