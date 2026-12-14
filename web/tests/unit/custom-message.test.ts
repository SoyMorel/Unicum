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
  it('aclara el talle especial', () => {
    const msg = buildCustomMessage({ garment: 'remera', version: 'premium', color: 'blanco', size: '6', zones: ['pecho'] }, opts, '¡Hola Unicum!');
    expect(msg).toContain('talle 6 (especial)');
    expect(msg).toContain('estampa: pecho chico');
    expect(msg).not.toContain('Notas');
  });
  it('usa los nombres legibles de prenda y versión', () => {
    const msg = buildCustomMessage({ garment: 'canguro', version: 'cierre-nino', color: 'negro', size: '10', zones: ['frente'] }, opts, '¡Hola Unicum!');
    expect(msg).toContain('• Canguro con cierre niño, color negro, talle 10');
  });
});
