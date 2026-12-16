// Dibujo de cada prenda del armador, de frente y de espalda, y dónde va cada zona de estampa (bitácora 38).
// Todo en el mismo cuadro de 200 x 220. Es el dibujo de muestra hasta que lleguen las fotos de las prendas: cuando
// haya foto (ver fotos.ts) se usa la foto, y las zonas se acomodan acá mismo a la foto. Bitácora 52: las zonas de
// frente de todas y de espalda de remera, chomba, musculosa y buzo ya están medidas sobre las fotos del dueño.
export { zonasDe } from '../custom';

export type Vista = 'front' | 'back';
// x, y, ancho, alto dentro del cuadro de 200 x 220.
export type Caja = [number, number, number, number];

type Prenda = {
  cuerpo: Record<Vista, string>;
  detalles: Record<Vista, string[]>;
  zonas: Record<Vista, Record<string, Caja>>;
};

const REMERA = 'M62 22 L86 12 Q100 26 114 12 L138 22 L178 50 L160 80 L142 70 L142 204 L58 204 L58 70 L40 80 L22 50 Z';
const MUSCULOSA = 'M74 12 Q80 52 100 54 Q120 52 126 12 L142 16 Q140 62 152 84 L152 204 L48 204 L48 84 Q60 62 58 16 Z';
const BUZO = 'M68 40 L88 32 Q100 44 112 32 L132 40 L166 66 L178 170 L158 174 L146 102 L144 196 L56 196 L54 102 L42 174 L22 170 L34 66 Z';
const CAMPERA = 'M64 32 Q70 6 100 4 Q130 6 136 32 L176 58 L194 178 L170 184 L152 94 L150 204 L50 204 L48 94 L30 184 L6 178 L24 58 Z';
const SHORT = 'M40 40 L160 40 L170 150 L110 158 L100 98 L90 158 L30 150 Z';
const PANTALON = 'M50 10 L150 10 L162 206 L114 210 L100 72 L86 210 L38 206 Z';
const GORRA_FRENTE = 'M40 128 Q38 50 100 44 Q162 50 160 128 Z M28 130 Q100 112 172 130 Q176 150 100 152 Q24 150 28 130 Z';
const ALMOHADON = 'M30 40 Q100 30 170 40 Q178 110 170 180 Q100 190 30 180 Q22 110 30 40 Z';
const GORRA_ATRAS = 'M40 132 Q38 52 100 46 Q162 52 160 132 Z';

export const PRENDAS: Record<string, Prenda> = {
  remera: {
    cuerpo: { front: REMERA, back: REMERA },
    detalles: { front: ['M86 12 Q100 30 114 12'], back: ['M86 12 Q100 20 114 12'] },
    zonas: { front: { frente: [70, 86, 60, 58], pecho: [114, 66, 16, 16] }, back: { espalda: [66, 66, 62, 76] } },
  },
  chomba: {
    cuerpo: { front: REMERA, back: REMERA },
    detalles: {
      front: ['M86 12 L92 30 L100 20 L108 30 L114 12', 'M100 20 L100 50', 'M98 32 h4', 'M98 42 h4'],
      back: ['M86 12 Q100 22 114 12'],
    },
    zonas: { front: { frente: [67, 86, 56, 56], pecho: [118, 62, 16, 16] }, back: { espalda: [66, 62, 68, 80] } },
  },
  musculosa: {
    cuerpo: { front: MUSCULOSA, back: MUSCULOSA },
    detalles: { front: [], back: ['M74 12 Q100 30 126 12'] },
    zonas: { front: { frente: [72, 86, 56, 58], pecho: [112, 66, 16, 16] }, back: { espalda: [72, 62, 56, 72] } },
  },
  buzo: {
    cuerpo: { front: BUZO, back: BUZO },
    detalles: { front: ['M88 32 Q100 50 112 32', 'M56 184 L144 184'], back: ['M88 32 Q100 40 112 32', 'M56 184 L144 184'] },
    zonas: { front: { frente: [74, 92, 52, 44], pecho: [128, 84, 14, 14] }, back: { espalda: [68, 76, 64, 76] } },
  },
  campera: {
    cuerpo: { front: CAMPERA, back: CAMPERA },
    detalles: {
      front: ['M78 34 Q100 62 122 34', 'M70 152 L130 152 L140 190 L60 190 Z', 'M94 58 L94 84', 'M106 58 L106 84'],
      back: ['M76 32 Q100 78 124 32'],
    },
    zonas: { front: { frente: [74, 88, 52, 50], pecho: [114, 62, 18, 18] }, back: { espalda: [64, 82, 72, 84] } },
  },
  short: {
    cuerpo: { front: SHORT, back: SHORT },
    detalles: { front: ['M40 54 L160 54', 'M96 54 L92 70', 'M104 54 L108 70'], back: ['M40 54 L160 54'] },
    // Una sola estampa, adelante (bitácora 53: el dueño no quiere espalda en short ni pantalón).
    zonas: { front: { frente: [40, 68, 32, 32] }, back: {} },
  },
  pantalon: {
    cuerpo: { front: PANTALON, back: PANTALON },
    detalles: { front: ['M50 24 L150 24', 'M96 24 L92 40', 'M104 24 L108 40'], back: ['M50 24 L150 24'] },
    zonas: { front: { frente: [58, 44, 26, 26] }, back: {} },
  },
  gorra: {
    cuerpo: { front: GORRA_FRENTE, back: GORRA_ATRAS },
    detalles: { front: ['M100 44 L100 126'], back: ['M100 46 L100 104', 'M80 132 Q100 106 120 132'] },
    // Una sola estampa, adelante (bitácora 51: pedido del dueño).
    zonas: { front: { frente: [70, 60, 60, 44] }, back: {} },
  },
  almohadon: {
    cuerpo: { front: ALMOHADON, back: ALMOHADON },
    detalles: { front: [], back: [] },
    // Una sola estampa, adelante (bitácora 53: el dueño sumó los almohadones al armador; las banderas no).
    zonas: { front: { frente: [64, 66, 82, 74] }, back: {} },
  },
};

// Borde claro u oscuro según qué tan clara sea la prenda.
export function esClaro(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
}

// El dibujo de la prenda como SVG (texto), pintado del color elegido. Se usa en la vista previa y en la foto que se
// guarda. El color tiene que ser un #rrggbb: nada más entra en el dibujo.
export function siluetaSvg(id: string, vista: Vista, hex: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error('color inválido');
  const p = PRENDAS[id] ?? PRENDAS.remera;
  const linea = esClaro(hex) ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.35)';
  const detalles = p.detalles[vista].map((d) => `<path d="${d}" fill="none" stroke="${linea}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220" width="400" height="440">`
    + `<defs><linearGradient id="s" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.18"/><stop offset="0.6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/></linearGradient></defs>`
    + `<path d="${p.cuerpo[vista]}" fill="${hex}" stroke="${linea}" stroke-width="1.5" stroke-linejoin="round"/>`
    + `<path d="${p.cuerpo[vista]}" fill="url(#s)"/>${detalles}</svg>`;
}
