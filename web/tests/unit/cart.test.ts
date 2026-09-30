import { describe, it, expect } from 'vitest';
import { addLine, setQty, removeLine, pruneLines, countItems, decodeCart, lineKey, MAX_QTY, type CartLine } from '../../src/lib/cart/cart';

const dibuM: CartLine = { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 };

describe('carrito', () => {
  it('agregar el mismo ítem suma cantidad', () => {
    const lines = addLine(addLine([], dibuM), { ...dibuM, qty: 2 });
    expect(lines).toEqual([{ ...dibuM, qty: 3 }]);
  });
  it('mismo producto con otro talle es otra línea', () => {
    expect(addLine([dibuM], { ...dibuM, size: 'L' })).toHaveLength(2);
  });
  it('la cantidad no pasa del máximo', () => {
    expect(addLine([{ ...dibuM, qty: 98 }], { ...dibuM, qty: 5 })[0].qty).toBe(MAX_QTY);
    expect(setQty([dibuM], lineKey(dibuM), 500)[0].qty).toBe(MAX_QTY);
  });
  it('cantidad 0 quita la línea', () => {
    expect(setQty([dibuM], lineKey(dibuM), 0)).toEqual([]);
  });
  it('quitar y contar', () => {
    const lines = [dibuM, { ...dibuM, size: 'L', qty: 2 }];
    expect(countItems(lines)).toBe(3);
    expect(removeLine(lines, lineKey(dibuM))).toHaveLength(1);
  });
  it('descarta productos que ya no existen', () => {
    expect(pruneLines([dibuM, { ...dibuM, productId: 'borrado' }], (l) => l.productId === 'scaloneta-05')).toEqual([dibuM]);
  });
  it('no modifica el array original', () => {
    const lines = [dibuM];
    addLine(lines, dibuM);
    expect(lines).toEqual([dibuM]);
  });
});

describe('decodeCart', () => {
  it('lee un carrito válido', () => {
    expect(decodeCart(JSON.stringify([dibuM]))).toEqual([dibuM]);
  });
  it('JSON roto, vacío u otra forma → carrito vacío', () => {
    expect(decodeCart('{roto')).toEqual([]);
    expect(decodeCart(undefined)).toEqual([]);
    expect(decodeCart('{"items":[]}')).toEqual([]);
  });
  it('descarta líneas inválidas y conserva las buenas', () => {
    const raw = JSON.stringify([dibuM, { productId: 1 }, { ...dibuM, size: 'L', qty: 0 }, { ...dibuM, size: 'S', qty: 2.5 }]);
    expect(decodeCart(raw)).toEqual([dibuM]);
  });
});
