import { describe, it, expect } from 'vitest';
import { cajaVisible, muyGrande, procesarFondo, quitarFondo, type Pixeles } from '../../src/lib/armador/fondo';

// Imagen de prueba: w x h, pintada con una función (x, y) => [r, g, b, a].
function imagen(w: number, h: number, pintar: (x: number, y: number) => number[]): Pixeles {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(pintar(x, y), (y * w + x) * 4);
  return { data, width: w, height: h };
}
const alfa = (img: Pixeles, x: number, y: number) => img.data[(y * img.width + x) * 4 + 3];
const blanco = [255, 255, 255, 255];
const negro = [0, 0, 0, 255];

describe('sacar el fondo del dibujo (simple, en el navegador)', () => {
  it('un logo negro sobre fondo blanco: el fondo se va y el logo queda', () => {
    const img = imagen(40, 40, (x, y) => (x >= 12 && x < 28 && y >= 12 && y < 28 ? negro : blanco));
    expect(quitarFondo(img)).toEqual({ quitado: true });
    expect(alfa(img, 0, 0)).toBe(0);
    expect(alfa(img, 5, 30)).toBe(0);
    expect(alfa(img, 20, 20)).toBe(255);
  });
  it('lo blanco adentro del dibujo (encerrado por el trazo) no se borra', () => {
    const anillo = (x: number, y: number) => x >= 8 && x < 32 && y >= 8 && y < 32 && !(x >= 12 && x < 28 && y >= 12 && y < 28);
    const img = imagen(40, 40, (x, y) => (anillo(x, y) ? negro : blanco));
    quitarFondo(img);
    expect(alfa(img, 2, 2)).toBe(0);
    expect(alfa(img, 20, 20)).toBe(255);
  });
  it('un fondo de color parejo (con un poco de ruido de foto) también se va', () => {
    const img = imagen(40, 40, (x, y) => (x >= 14 && x < 26 && y >= 14 && y < 26 ? [250, 220, 0, 255] : [30 + ((x * 7 + y * 3) % 9), 90, 200, 255]));
    expect(quitarFondo(img).quitado).toBe(true);
    expect(alfa(img, 1, 1)).toBe(0);
    expect(alfa(img, 20, 20)).toBe(255);
  });
  it('si ya viene sin fondo (transparente), no se toca', () => {
    const img = imagen(20, 20, (x, y) => (x > 5 && x < 15 && y > 5 && y < 15 ? negro : [0, 0, 0, 0]));
    const antes = img.data.slice();
    expect(quitarFondo(img)).toEqual({ quitado: false, motivo: 'transparente' });
    expect(img.data).toEqual(antes);
  });
  it('una foto con un fondo de muchos colores no se toca (lo preparamos nosotros)', () => {
    const img = imagen(30, 30, (x, y) => [(x * 37) % 256, (y * 53) % 256, ((x + y) * 29) % 256, 255]);
    const antes = img.data.slice();
    expect(quitarFondo(img)).toEqual({ quitado: false, motivo: 'foto' });
    expect(img.data).toEqual(antes);
  });
  it('sin el fondo, el dibujo se recorta a lo que se ve (así ocupa toda la zona de estampa)', () => {
    const img = imagen(40, 30, (x, y) => (x >= 10 && x < 30 && y >= 5 && y < 15 ? negro : blanco));
    quitarFondo(img);
    expect(cajaVisible(img)).toEqual([10, 5, 20, 10]);
  });
  it('una imagen toda transparente no tiene nada que recortar', () => {
    expect(cajaVisible(imagen(4, 4, () => [0, 0, 0, 0]))).toBeNull();
  });
  it('el borde del dibujo queda suave (no serruchado)', () => {
    // Un gris intermedio entre el fondo y el dibujo, pegado al fondo, queda medio transparente.
    const img = imagen(30, 30, (x, y) => (x === 10 && y > 8 && y < 20 ? [200, 200, 200, 255] : x > 10 && x < 20 && y > 8 && y < 20 ? negro : blanco));
    quitarFondo(img);
    const a = alfa(img, 10, 14);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(255);
  });
});

// Bitácora 63: el armador no se traba ni se queda sin memoria con fotos gigantes.
describe('fotos gigantes', () => {
  it('acepta fotos de celular (hasta 50 megapíxeles) y frena las más grandes', () => {
    expect(muyGrande(4000, 3000)).toBe(false);
    expect(muyGrande(8160, 6120)).toBe(false); // 50 MP
    expect(muyGrande(12000, 12000)).toBe(true);
  });

  it('procesarFondo saca el fondo y dice qué recortar, todo de una (es lo que corre en segundo plano)', () => {
    const img = imagen(40, 20, (x, y) => (x >= 10 && x < 30 && y >= 5 && y < 15 ? negro : blanco));
    expect(procesarFondo(img)).toEqual({ resultado: { quitado: true }, caja: [10, 5, 20, 10] });
    const foto = imagen(4, 4, (x, y) => [x * 60, y * 60, 128, 255]);
    expect(procesarFondo(foto)).toEqual({ resultado: { quitado: false, motivo: 'foto' }, caja: null });
  });

  it('un dibujo de 1200 x 1200 con mucho fondo se procesa rápido', () => {
    const img = imagen(1200, 1200, (x, y) => (x > 500 && x < 700 && y > 500 && y < 700 ? negro : blanco));
    const t = performance.now();
    procesarFondo(img);
    expect(performance.now() - t).toBeLessThan(60);
  });
});
