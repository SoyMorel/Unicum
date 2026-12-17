// Sacar el fondo del dibujo que sube la persona, simple y en su propio navegador (no se sube a ningún lado).
// Sirve para lo más común: un logo o un dibujo sobre un fondo liso (blanco, negro o de un color). Se pinta "con balde"
// desde los bordes: solo se borra el fondo que toca el borde, así lo blanco que queda adentro del dibujo (encerrado por
// el trazo) no se borra. Si el fondo es una foto con muchos colores, no se toca: eso lo preparamos nosotros antes de
// estampar (el armador lo avisa).

export type Pixeles = { data: Uint8ClampedArray; width: number; height: number };
export type Resultado = { quitado: true } | { quitado: false; motivo: 'transparente' | 'foto' };

// Qué tan parecido al fondo tiene que ser un color para borrarse (distancia en rojo-verde-azul, de 0 a 441).
const PARECIDO = 60;
const PARECIDO2 = PARECIDO * PARECIDO;

// Fotos de más de 50 megapíxeles no se abren: en un celular pueden dejar al navegador sin memoria (bitácora 63).
// Las cámaras de celular sacan de 12 a 50; más que eso es raro y la persona puede mandar una captura.
export const PIXELES_MAX = 51_000_000;
export const muyGrande = (ancho: number, alto: number) => ancho * alto > PIXELES_MAX;

export function quitarFondo(img: Pixeles): Resultado {
  const { data, width: w, height: h } = img;
  const borde: number[] = [];
  for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) borde.push(y * w, y * w + w - 1);

  // Ya viene sin fondo (la mitad del borde es transparente): no hay nada que sacar.
  const transparentes = borde.filter((i) => data[i * 4 + 3] < 200).length;
  if (transparentes > borde.length / 2) return { quitado: false, motivo: 'transparente' };

  // El color del fondo: el del medio de los bordes, canal por canal (así unas manchitas no lo cambian).
  const medio = (c: number) => {
    const v = borde.map((i) => data[i * 4 + c]).sort((a, b) => a - b);
    return v[v.length >> 1];
  };
  const [r0, g0, b0] = [medio(0), medio(1), medio(2)];
  // Distancia al cuadrado (sin raíz: se compara contra PARECIDO²). Es lo que más se repite: tiene que ser liviano.
  const distancia2 = (i: number) => {
    const k = i * 4;
    const dr = data[k] - r0, dg = data[k + 1] - g0, db = data[k + 2] - b0;
    return dr * dr + dg * dg + db * db;
  };
  const distancia = (i: number) => Math.sqrt(distancia2(i));

  // Si el borde no es mayormente de ese color, es una foto: no se toca.
  const parejos = borde.filter((i) => distancia2(i) < PARECIDO2).length;
  if (parejos < borde.length * 0.7) return { quitado: false, motivo: 'foto' };

  // Balde desde los bordes.
  const total = w * h;
  const esFondo = new Uint8Array(total);
  const pila = new Int32Array(total);
  let n = 0;
  const probar = (j: number) => {
    if (esFondo[j] || distancia2(j) >= PARECIDO2) return;
    esFondo[j] = 1;
    pila[n++] = j;
  };
  for (const i of borde) probar(i);
  while (n) {
    const i = pila[--n];
    const x = i % w;
    if (x > 0) probar(i - 1);
    if (x < w - 1) probar(i + 1);
    if (i >= w) probar(i - w);
    if (i < total - w) probar(i + w);
  }

  // Borde suave: lo que toca el fondo y se le parece un poco queda medio transparente (si no, queda serruchado).
  const alfa = new Uint8ClampedArray(total);
  for (let i = 0; i < total; i++) {
    if (esFondo[i]) continue;
    const x = i % w;
    const tocaFondo = (x > 0 && esFondo[i - 1]) || (x < w - 1 && esFondo[i + 1]) || (i >= w && esFondo[i - w]) || (i < w * (h - 1) && esFondo[i + w]);
    alfa[i] = tocaFondo ? Math.min(255, Math.round((255 * (distancia(i) - PARECIDO)) / PARECIDO)) : 255;
  }
  for (let i = 0; i < total; i++) data[i * 4 + 3] = esFondo[i] ? 0 : Math.min(data[i * 4 + 3], alfa[i]);
  return { quitado: true };
}

// El rectángulo donde hay algo que se ve (x, y, ancho, alto), o null si todo es transparente. Sirve para recortar el
// aire que queda alrededor del dibujo cuando se va el fondo: así el dibujo ocupa toda la zona de estampa.
export function cajaVisible(img: Pixeles): [number, number, number, number] | null {
  const { data, width: w, height: h } = img;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] <= 10) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

// Todo lo que hace falta de una vez (es lo que corre en segundo plano, en fondo.worker.ts): saca el fondo si es liso y
// dice qué recortar. Sin fondo liso (una foto) no hay recorte: va la imagen entera.
export function procesarFondo(img: Pixeles): { resultado: Resultado; caja: [number, number, number, number] | null } {
  const resultado = quitarFondo(img);
  const caja = resultado.quitado || resultado.motivo === 'transparente' ? cajaVisible(img) : null;
  return { resultado, caja };
}
