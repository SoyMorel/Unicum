import { describe, it, expect, vi } from 'vitest';
import { isAvailableLine, orderFromCart, resolveCustomLine, resolveLine, type CartLookup } from '../../src/lib/order/fromCart';
import { buildMessage } from '../../src/lib/order/buildMessage';
import { whatsappUrl, createWhatsAppChannel } from '../../src/lib/order/whatsapp';
import type { CustomLine } from '../../src/lib/cart/cart';

const lookup: CartLookup = {
  products: {
    'scaloneta-05': { code: 'SCA-05', model: '05', editionName: 'Edición Scaloneta', garment: 'remera', garmentLabel: 'Remera', thumb: '/t.webp', colors: ['negro'], sizes: ['M', 'XXL'] },
    'eterno-04': { code: 'ETE-04', model: '04', editionName: 'Edición Eterno', garment: 'buzo', garmentLabel: 'Buzo', thumb: '/u.webp', colors: ['gris'], sizes: ['L'] },
  },
  pricing: { remera: { base: 30000, special: { XXL: 34000 } }, buzo: { base: 25000 } },
  colorLabels: { negro: 'Negro', gris: 'Gris' },
  colorHex: { negro: '#0b0b0b', gris: '#5f5f63' },
  custom: {
    garments: { buzo: { label: 'Buzo', colors: ['negro', 'gris'], sizes: ['L'], price: 45000 } },
    zoneLabels: { frente: 'Frente', espalda: 'Espalda', pecho: 'Pecho chico' },
  },
};
const buzoLine: CustomLine = { kind: 'custom', garment: 'buzo', color: 'negro', size: 'L', zones: ['frente', 'espalda'], notes: 'Letras doradas', qty: 1 };
const now = new Date('2026-09-29T12:00:00Z');
const base = 'https://unicum.test';

describe('orderFromCart', () => {
  it('arma ítems con código, modelo, etiquetas, precio por talle y total', () => {
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'XXL', qty: 2 },
      { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
    ], lookup, now);
    expect(order).toEqual({
      kind: 'cart',
      createdAt: '2026-09-29T12:00:00.000Z',
      custom: [],
      items: [
        { productId: 'scaloneta-05', code: 'SCA-05', model: '05', edition: 'Edición Scaloneta', garment: 'Remera', color: 'Negro', size: 'XXL', qty: 2, unitPrice: 34000 },
        { productId: 'eterno-04', code: 'ETE-04', model: '04', edition: 'Edición Eterno', garment: 'Buzo', color: 'Gris', size: 'L', qty: 1, unitPrice: 25000 },
      ],
      total: 93000,
    });
  });
  it('ignora productos que ya no existen', () => {
    expect(resolveLine({ productId: 'borrado', color: 'negro', size: 'M', qty: 1 }, lookup)).toBeNull();
    expect(orderFromCart([{ productId: 'borrado', color: 'negro', size: 'M', qty: 1 }], lookup, now).items).toEqual([]);
  });
});

describe('variantes que ya no se ofrecen', () => {
  it('descarta un color que el producto ya no ofrece', () => {
    expect(resolveLine({ productId: 'scaloneta-05', color: 'azul-marino', size: 'M', qty: 1 }, lookup)).toBeNull();
  });
  it('descarta un talle que el producto ya no ofrece', () => {
    expect(resolveLine({ productId: 'scaloneta-05', color: 'negro', size: 'S', qty: 1 }, lookup)).toBeNull();
  });
  it('descarta una combinación que quedó sin stock', () => {
    const conStock = { ...lookup, products: { ...lookup.products, 'scaloneta-05': { ...lookup.products['scaloneta-05'], variants: [{ color: 'negro', size: 'M', stock: 0 }, { color: 'negro', size: 'XXL', stock: 2 }] } } };
    expect(resolveLine({ productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 }, conStock)).toBeNull();
    expect(resolveLine({ productId: 'scaloneta-05', color: 'negro', size: 'XXL', qty: 1 }, conStock)).not.toBeNull();
    expect(orderFromCart([{ productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 }], conStock, now).items).toEqual([]);
  });
});

describe('buildMessage', () => {
  const twoItems = () => orderFromCart([
    { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 2 },
    { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
  ], lookup, now);

  it('pedido del catálogo con código, link a la foto y precios', () => {
    expect(buildMessage(twoItems(), { baseUrl: base })).toBe(
      'Hola Unicum! Quiero consultar por:\n'
      + '• Remera · Edición Scaloneta N° 05, color negro, talle M ×2, $60.000\n'
      + '  Ver foto: https://unicum.test/p/scaloneta-05\n'
      + '• Buzo · Edición Eterno N° 04, color gris, talle L ×1, $25.000\n'
      + '  Ver foto: https://unicum.test/p/eterno-04\n'
      + 'Total estimado: $85.000',
    );
  });
  it('el código no se le muestra al cliente, con o sin dirección base', () => {
    const text = buildMessage(twoItems());
    expect(text).not.toContain('SCA-05');
    expect(buildMessage(twoItems(), { baseUrl: base })).not.toContain('SCA-05');
    expect(text).not.toContain('Ver foto');
  });
  it('si hay precios provisorios (0) no muestra montos ni total', () => {
    const provisorio = { ...lookup, pricing: { remera: { base: 0 }, buzo: { base: 25000 } } };
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 },
      { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
    ], provisorio, now);
    const text = buildMessage(order, { baseUrl: base });
    expect(text).not.toContain('$');
    expect(text).not.toContain('Total');
  });
  it('solo diseños personalizados', () => {
    expect(buildMessage(orderFromCart([buzoLine], lookup, now))).toBe(
      'Hola Unicum! Quiero consultar por:\n'
      + 'Diseños personalizados:\n'
      + '• Buzo, color negro, talle L ×1, estampa: frente + espalda\n'
      + '  Notas: Letras doradas\n'
      + 'Te paso mi diseño en PNG por acá.',
    );
  });
  it('productos del Shop y diseños juntos en un solo mensaje', () => {
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 },
      { ...buzoLine, notes: undefined, zones: ['pecho'], qty: 2 },
    ], lookup, now);
    expect(buildMessage(order, { baseUrl: base })).toBe(
      'Hola Unicum! Quiero consultar por:\n'
      + '• Remera · Edición Scaloneta N° 05, color negro, talle M ×1, $30.000\n'
      + '  Ver foto: https://unicum.test/p/scaloneta-05\n'
      + 'Diseños personalizados:\n'
      + '• Buzo, color negro, talle L ×2, estampa: pecho chico\n'
      + 'Total estimado: $30.000 (los diseños personalizados se cotizan aparte)\n'
      + 'Te paso mi diseño en PNG por acá.',
    );
  });
});

describe('diseños personalizados guardados', () => {
  it('se resuelven con etiquetas y precio "desde"', () => {
    expect(resolveCustomLine(buzoLine, lookup)).toMatchObject({
      garment: 'Buzo', color: 'Negro', size: 'L', zones: ['Frente', 'Espalda'], notes: 'Letras doradas', qty: 1, startingPrice: 45000,
    });
  });
  it('se descartan si la prenda, el color, el talle o una zona ya no existen', () => {
    expect(resolveCustomLine({ ...buzoLine, garment: 'musculosa' }, lookup)).toBeNull();
    expect(resolveCustomLine({ ...buzoLine, color: 'rojo' }, lookup)).toBeNull();
    expect(resolveCustomLine({ ...buzoLine, size: 'S' }, lookup)).toBeNull();
    expect(resolveCustomLine({ ...buzoLine, zones: ['manga'] }, lookup)).toBeNull();
    expect(isAvailableLine({ ...buzoLine, zones: ['manga'] }, lookup)).toBe(false);
    expect(isAvailableLine(buzoLine, lookup)).toBe(true);
    expect(orderFromCart([{ ...buzoLine, size: 'S' }], lookup, now).custom).toEqual([]);
  });
});

describe('WhatsApp', () => {
  it('codifica tildes, ñ, comillas, & , # y emojis', () => {
    const text = 'Año "Ñandú" & #1 ⭐ ×2 N° 05';
    const url = whatsappUrl('5491131514981', text);
    expect(url.startsWith('https://wa.me/5491131514981?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(text);
    expect(url.split('?text=')[1]).not.toMatch(/[ "&#]/);
  });
  it('el canal abre el link con el mensaje y la foto del sitio actual', async () => {
    const open = vi.fn();
    const channel = createWhatsAppChannel('5491131514981', 'Hola Unicum!', open, () => base);
    await channel.send(orderFromCart([{ productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 }], lookup, now));
    expect(open).toHaveBeenCalledOnce();
    const text = decodeURIComponent((open.mock.calls[0][0] as string).split('?text=')[1]);
    expect(text).toContain('• Remera · Edición Scaloneta N° 05, color negro');
    expect(text).toContain('Ver foto: https://unicum.test/p/scaloneta-05');
  });
});
