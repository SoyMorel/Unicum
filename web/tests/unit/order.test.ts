import { describe, it, expect, vi } from 'vitest';
import { isAvailableLine, orderFromCart, resolveCustomLine, resolveLine, type CartLookup } from '../../src/lib/order/fromCart';
import { buildMessage } from '../../src/lib/order/buildMessage';
import { whatsappUrl, createWhatsAppChannel } from '../../src/lib/order/whatsapp';
import type { CustomLine } from '../../src/lib/cart/cart';
import type { PriceVersion } from '../../src/lib/pricing';

// Versiones ya resueltas (con sus talles), como las arma el sitio.
const remeraVersions: PriceVersion[] = [
  { id: 'premium', label: 'Premium adulto', price: 30000, sizes: ['M', 'L'], special: { sizes: ['8'], price: 34000 } },
  { id: 'premium-nino', label: 'Premium niño', price: 15000, sizes: ['8', '10'] },
];
const canguroVersions: PriceVersion[] = [
  { id: 'clasico', label: 'Línea clásica', price: 25000, sizes: ['L'] },
  { id: 'premium', label: 'Premium adulto', price: 45000, sizes: ['L'] },
];
const lookup: CartLookup = {
  products: {
    'scaloneta-05': { code: 'SCA-05', model: '05', editionName: 'Edición Scaloneta', garment: 'remera', garmentLabel: 'Remera', thumb: '/t.webp', colors: ['negro'], versions: remeraVersions },
    'eterno-04': { code: 'ETE-04', model: '04', editionName: 'Edición Eterno', garment: 'canguro', garmentLabel: 'Canguro', thumb: '/u.webp', colors: ['gris'], versions: canguroVersions },
  },
  colorLabels: { negro: 'Negro', gris: 'Gris' },
  colorHex: { negro: '#0b0b0b', gris: '#5f5f63' },
  custom: {
    garments: { canguro: { label: 'Canguro', colors: ['negro', 'gris'], versions: canguroVersions } },
    zoneLabels: { frente: 'Frente', espalda: 'Espalda', pecho: 'Pecho chico' },
  },
};
const canguroLine: CustomLine = { kind: 'custom', garment: 'canguro', version: 'premium', color: 'negro', size: 'L', zones: ['frente', 'espalda'], notes: 'Letras doradas', qty: 1 };
const now = new Date('2026-09-29T12:00:00Z');
const base = 'https://unicum.test';

describe('orderFromCart', () => {
  it('arma ítems con código, modelo, versión, etiquetas, precio por versión y talle, y total', () => {
    const order = orderFromCart([
      { productId: 'scaloneta-05', version: 'premium', color: 'negro', size: '8', qty: 2 },
      { productId: 'eterno-04', version: 'clasico', color: 'gris', size: 'L', qty: 1 },
    ], lookup, now);
    expect(order).toEqual({
      kind: 'cart',
      createdAt: '2026-09-29T12:00:00.000Z',
      custom: [],
      items: [
        { productId: 'scaloneta-05', code: 'SCA-05', model: '05', edition: 'Edición Scaloneta', garment: 'Remera', version: 'Premium adulto', color: 'Negro', size: '8', special: true, qty: 2, unitPrice: 34000 },
        { productId: 'eterno-04', code: 'ETE-04', model: '04', edition: 'Edición Eterno', garment: 'Canguro', version: 'Línea clásica', color: 'Gris', size: 'L', special: false, qty: 1, unitPrice: 25000 },
      ],
      total: 93000,
    });
  });
  it('el mismo talle puede ser común en una versión y especial en otra', () => {
    expect(resolveLine({ productId: 'scaloneta-05', version: 'premium-nino', color: 'negro', size: '8', qty: 1 }, lookup)).toMatchObject({ special: false, unitPrice: 15000 });
  });
  it('un carrito guardado antes de las versiones usa la primera versión', () => {
    expect(resolveLine({ productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 }, lookup)).toMatchObject({ version: 'Línea clásica', unitPrice: 25000 });
  });
  it('descarta una versión que ya no existe o un talle que esa versión no tiene', () => {
    expect(resolveLine({ productId: 'eterno-04', version: 'borrada', color: 'gris', size: 'L', qty: 1 }, lookup)).toBeNull();
    expect(resolveLine({ productId: 'scaloneta-05', version: 'premium-nino', color: 'negro', size: 'M', qty: 1 }, lookup)).toBeNull();
  });
  it('ignora productos que ya no existen', () => {
    expect(resolveLine({ productId: 'borrado', color: 'negro', size: 'M', qty: 1 }, lookup)).toBeNull();
    expect(orderFromCart([{ productId: 'borrado', color: 'negro', size: 'M', qty: 1 }], lookup, now).items).toEqual([]);
  });
});

describe('variantes que ya no se ofrecen', () => {
  it('descarta un color que el producto ya no ofrece', () => {
    expect(resolveLine({ productId: 'scaloneta-05', version: 'premium', color: 'azul-marino', size: 'M', qty: 1 }, lookup)).toBeNull();
  });
  it('descarta un talle que la versión ya no ofrece', () => {
    expect(resolveLine({ productId: 'scaloneta-05', version: 'premium', color: 'negro', size: 'S', qty: 1 }, lookup)).toBeNull();
  });
  it('descarta una combinación que quedó sin stock', () => {
    const conStock = { ...lookup, products: { ...lookup.products, 'scaloneta-05': { ...lookup.products['scaloneta-05'], variants: [{ color: 'negro', size: 'M', stock: 0 }, { color: 'negro', size: 'L', stock: 2 }] } } };
    expect(resolveLine({ productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 }, conStock)).toBeNull();
    expect(resolveLine({ productId: 'scaloneta-05', color: 'negro', size: 'L', qty: 1 }, conStock)).not.toBeNull();
    expect(orderFromCart([{ productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 }], conStock, now).items).toEqual([]);
  });
});

describe('buildMessage', () => {
  const twoItems = () => orderFromCart([
    { productId: 'scaloneta-05', version: 'premium', color: 'negro', size: 'M', qty: 2 },
    { productId: 'eterno-04', version: 'clasico', color: 'gris', size: 'L', qty: 1 },
  ], lookup, now);

  it('pedido del catálogo con la versión, link a la foto y precios', () => {
    expect(buildMessage(twoItems(), { baseUrl: base })).toBe(
      'Hola Unicum! Quiero consultar por:\n'
      + '• Remera premium adulto · Edición Scaloneta N° 05, color negro, talle M ×2, $60.000\n'
      + '  Ver foto: https://unicum.test/p/scaloneta-05\n'
      + '• Canguro línea clásica · Edición Eterno N° 04, color gris, talle L ×1, $25.000\n'
      + '  Ver foto: https://unicum.test/p/eterno-04\n'
      + 'Total estimado: $85.000',
    );
  });
  it('un talle especial lo aclara', () => {
    const order = orderFromCart([{ productId: 'scaloneta-05', version: 'premium', color: 'negro', size: '8', qty: 1 }], lookup, now);
    expect(buildMessage(order)).toContain('talle 8 (especial) ×1, $34.000');
  });
  it('el código no se le muestra al cliente, con o sin dirección base', () => {
    const text = buildMessage(twoItems());
    expect(text).not.toContain('SCA-05');
    expect(buildMessage(twoItems(), { baseUrl: base })).not.toContain('SCA-05');
    expect(text).not.toContain('Ver foto');
  });
  it('si hay precios provisorios (0) no muestra montos ni total', () => {
    const sinPrecio = { ...lookup.products['scaloneta-05'], versions: [{ ...remeraVersions[0], price: 0 }] };
    const provisorio = { ...lookup, products: { ...lookup.products, 'scaloneta-05': sinPrecio } };
    const order = orderFromCart([
      { productId: 'scaloneta-05', version: 'premium', color: 'negro', size: 'M', qty: 1 },
      { productId: 'eterno-04', version: 'clasico', color: 'gris', size: 'L', qty: 1 },
    ], provisorio, now);
    const text = buildMessage(order, { baseUrl: base });
    expect(text).not.toContain('$');
    expect(text).not.toContain('Total');
  });
  it('solo diseños personalizados', () => {
    expect(buildMessage(orderFromCart([canguroLine], lookup, now))).toBe(
      'Hola Unicum! Quiero consultar por:\n'
      + 'Diseños personalizados:\n'
      + '• Canguro premium adulto, color negro, talle L ×1, estampa: frente + espalda\n'
      + '  Notas: Letras doradas\n'
      + 'Te paso mi diseño en PNG por acá.',
    );
  });
  it('productos del Shop y diseños juntos en un solo mensaje', () => {
    const order = orderFromCart([
      { productId: 'scaloneta-05', version: 'premium', color: 'negro', size: 'M', qty: 1 },
      { ...canguroLine, notes: undefined, zones: ['pecho'], qty: 2 },
    ], lookup, now);
    expect(buildMessage(order, { baseUrl: base })).toBe(
      'Hola Unicum! Quiero consultar por:\n'
      + '• Remera premium adulto · Edición Scaloneta N° 05, color negro, talle M ×1, $30.000\n'
      + '  Ver foto: https://unicum.test/p/scaloneta-05\n'
      + 'Diseños personalizados:\n'
      + '• Canguro premium adulto, color negro, talle L ×2, estampa: pecho chico\n'
      + 'Total estimado: $30.000 (los diseños personalizados se cotizan aparte)\n'
      + 'Te paso mi diseño en PNG por acá.',
    );
  });
});

describe('diseños personalizados guardados', () => {
  it('se resuelven con etiquetas, versión y precio "desde"', () => {
    expect(resolveCustomLine(canguroLine, lookup)).toMatchObject({
      garment: 'Canguro', version: 'Premium adulto', color: 'Negro', size: 'L', zones: ['Frente', 'Espalda'], notes: 'Letras doradas', qty: 1, startingPrice: 45000,
    });
  });
  it('se descartan si la prenda, la versión, el color, el talle o una zona ya no existen', () => {
    expect(resolveCustomLine({ ...canguroLine, garment: 'musculosa' }, lookup)).toBeNull();
    expect(resolveCustomLine({ ...canguroLine, version: 'borrada' }, lookup)).toBeNull();
    expect(resolveCustomLine({ ...canguroLine, color: 'rojo' }, lookup)).toBeNull();
    expect(resolveCustomLine({ ...canguroLine, size: 'S' }, lookup)).toBeNull();
    expect(resolveCustomLine({ ...canguroLine, zones: ['manga'] }, lookup)).toBeNull();
    expect(isAvailableLine({ ...canguroLine, zones: ['manga'] }, lookup)).toBe(false);
    expect(isAvailableLine(canguroLine, lookup)).toBe(true);
    expect(orderFromCart([{ ...canguroLine, size: 'S' }], lookup, now).custom).toEqual([]);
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
    await channel.send(orderFromCart([{ productId: 'scaloneta-05', version: 'premium', color: 'negro', size: 'M', qty: 1 }], lookup, now));
    expect(open).toHaveBeenCalledOnce();
    const text = decodeURIComponent((open.mock.calls[0][0] as string).split('?text=')[1]);
    expect(text).toContain('• Remera premium adulto · Edición Scaloneta N° 05, color negro');
    expect(text).toContain('Ver foto: https://unicum.test/p/scaloneta-05');
  });
});
