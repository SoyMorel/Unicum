import { describe, it, expect } from 'vitest';
import options from '../../src/data/options.json';
import { buildCustomMessage } from '../../src/lib/order/customMessage';
import type { Options } from '../../src/lib/schema';

const opts = options as unknown as Options;

describe('mensaje de WhatsApp de Personalizá', () => {
  it('describe el diseño en texto, sin precios, y avisa que manda el dibujo', () => {
    const msg = buildCustomMessage({ garment: 'remera', version: 'premium', color: 'negro', size: 'M', zones: ['frente', 'espalda'], notes: 'Logo chico' }, opts, '¡Hola Unicum!');
    expect(msg).toBe('¡Hola Unicum! Quiero mi diseño personalizado:\n• Remera premium adulto, color negro, talle M, estampa: frente + espalda\n  Notas: Logo chico\nTe paso mi dibujo o mi logo por acá.');
    expect(msg).not.toMatch(/\$/);
  });
  // Bitácora 66: notas de varios renglones quedan todas corridas, debajo de "Notas:" (no pegadas al margen).
  it('las notas de varios renglones quedan alineadas', () => {
    const msg = buildCustomMessage({ garment: 'remera', version: 'premium', color: 'negro', size: 'M', zones: ['frente'], notes: 'Logo chico\nEn dorado' }, opts, '¡Hola Unicum!');
    expect(msg).toContain('  Notas: Logo chico\n    En dorado\n');
  });
  it('aclara el talle especial', () => {
    const msg = buildCustomMessage({ garment: 'remera', version: 'premium', color: 'blanco', size: '6', zones: ['pecho'] }, opts, '¡Hola Unicum!');
    expect(msg).toContain('talle 6 (especial)');
    expect(msg).toContain('estampa: pecho chico');
    expect(msg).not.toContain('Notas');
  });
  it('usa los nombres legibles de prenda y versión', () => {
    const msg = buildCustomMessage({ garment: 'campera', version: 'cierre-nino', color: 'negro', size: '10', zones: ['frente'] }, opts, '¡Hola Unicum!');
    expect(msg).toContain('• Campera con cierre niño, color negro, talle 10');
  });
  it('si armó la prenda con su dibujo, avisa que manda la foto', () => {
    const msg = buildCustomMessage({ garment: 'remera', version: 'premium', color: 'negro', size: 'M', zones: ['frente'] }, opts, '¡Hola Unicum!', { conFoto: true });
    expect(msg.split(String.fromCharCode(10)).at(-1)).toBe('Te mando la foto de mi prenda armada.');
  });
  it('la gorra no dice talle (es único)', () => {
    const msg = buildCustomMessage({ garment: 'gorra', version: 'unica', color: 'negro', size: 'Único', zones: ['frente'] }, opts, '¡Hola Unicum!');
    expect(msg).toContain('• Gorra, color negro, estampa: frente');
  });
});
