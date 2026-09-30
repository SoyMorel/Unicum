import { describe, it, expect, vi } from 'vitest';
import { orderFromCart, resolveLine, type CartLookup } from '../../src/lib/order/fromCart';
import { buildMessage } from '../../src/lib/order/buildMessage';
import { whatsappUrl, createWhatsAppChannel } from '../../src/lib/order/whatsapp';
import type { CustomOrder } from '../../src/lib/order/types';

const lookup: CartLookup = {
  products: {
    'scaloneta-05': { name: 'Dibu Dibu', editionName: 'Edición Scaloneta', garment: 'remera', garmentLabel: 'Remera', thumb: '/t.webp', colors: ['negro'], sizes: ['M', 'XXL'] },
    'eterno-04': { name: 'Indio 1949', editionName: 'Edición Eterno', garment: 'buzo', garmentLabel: 'Buzo', thumb: '/u.webp', colors: ['gris'], sizes: ['L'] },
  },
  pricing: { remera: { base: 30000, special: { XXL: 34000 } }, buzo: { base: 25000 } },
  colorLabels: { negro: 'Negro', gris: 'Gris' },
};
const now = new Date('2026-09-29T12:00:00Z');

describe('orderFromCart', () => {
  it('arma ítems con etiquetas, precio por talle y total', () => {
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'XXL', qty: 2 },
      { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
    ], lookup, now);
    expect(order).toEqual({
      kind: 'catalog',
      createdAt: '2026-09-29T12:00:00.000Z',
      items: [
        { productId: 'scaloneta-05', name: 'Dibu Dibu', edition: 'Edición Scaloneta', garment: 'Remera', color: 'Negro', size: 'XXL', qty: 2, unitPrice: 34000 },
        { productId: 'eterno-04', name: 'Indio 1949', edition: 'Edición Eterno', garment: 'Buzo', color: 'Gris', size: 'L', qty: 1, unitPrice: 25000 },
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
  it('pedido del catálogo con precios', () => {
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 2 },
      { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
    ], lookup, now);
    expect(buildMessage(order)).toBe(
      'Hola Unicum! Quiero consultar por:\n'
      + '• Dibu Dibu (Edición Scaloneta), remera, color negro, talle M ×2, $60.000\n'
      + '• Indio 1949 (Edición Eterno), buzo, color gris, talle L ×1, $25.000\n'
      + 'Total estimado: $85.000',
    );
  });
  it('si hay precios provisorios (0) no muestra montos ni total', () => {
    const provisorio = { ...lookup, pricing: { remera: { base: 0 }, buzo: { base: 25000 } } };
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 },
      { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
    ], provisorio, now);
    const text = buildMessage(order);
    expect(text).not.toContain('$');
    expect(text).not.toContain('Total');
  });
  it('pedido personalizado', () => {
    const order: CustomOrder = { kind: 'custom', createdAt: now.toISOString(), garment: 'Buzo', color: 'Negro', size: 'L', zones: ['Frente', 'Espalda'] };
    expect(buildMessage(order)).toBe(
      'Hola Unicum! Quiero mi diseño personalizado:\n'
      + 'Buzo, color negro, talle L, estampa: frente + espalda.\n'
      + 'Te paso mi diseño en PNG por acá.',
    );
  });
  it('pedido personalizado con notas', () => {
    const order: CustomOrder = { kind: 'custom', createdAt: now.toISOString(), garment: 'Remera', color: 'Blanco', size: 'M', zones: ['Frente'], notes: 'Letras doradas' };
    expect(buildMessage(order)).toContain('\nNotas: Letras doradas\n');
  });
});

describe('WhatsApp', () => {
  it('codifica tildes, ñ, comillas, & , # y emojis', () => {
    const text = 'Año "Ñandú" & #1 ⭐ ×2';
    const url = whatsappUrl('5491131514981', text);
    expect(url.startsWith('https://wa.me/5491131514981?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(text);
    expect(url.split('?text=')[1]).not.toMatch(/[ "&#]/);
  });
  it('el canal abre el link con el mensaje', async () => {
    const open = vi.fn();
    const channel = createWhatsAppChannel('5491131514981', 'Hola Unicum!', open);
    await channel.send(orderFromCart([{ productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 }], lookup, now));
    expect(open).toHaveBeenCalledOnce();
    const url = open.mock.calls[0][0] as string;
    expect(decodeURIComponent(url.split('?text=')[1])).toContain('• Dibu Dibu (Edición Scaloneta)');
  });
});
