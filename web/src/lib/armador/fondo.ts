// Sacar el fondo del dibujo que sube la persona, simple y en su propio navegador (no se sube a ningún lado).
// Sirve para lo más común: un logo o un dibujo sobre un fondo liso (blanco, negro o de un color). Se pinta "con balde"
// desde los bordes: solo se borra el fondo que toca el borde, así lo blanco que queda adentro del dibujo (encerrado por
// el trazo) no se borra. Si el fondo es una foto con muchos colores, no se toca: eso lo preparamos nosotros antes de
// estampar (el armador lo avisa).

export type Pixeles = { data: Uint8ClampedArray; width: number; height: number };
export type Resultado = { quitado: true } | { quitado: false; motivo: 'transparente' | 'foto' };

// Qué tan parecido al fondo tiene que ser un color para borrarse (distancia en rojo-verde-azul, de 0 a 441).
const PARECIDO = 60;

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
  const fondo = [medio(0), medio(1), medio(2)];
  const distancia = (i: number) => Math.hypot(data[i * 4] - fondo[0], data[i * 4 + 1] - fondo[1], data[i * 4 + 2] - fondo[2]);

  // Si el borde no es mayormente de ese color, es una foto: no se toca.
  const parejos = borde.filter((i) => distancia(i) < PARECIDO).length;
  if (parejos < borde.length * 0.7) return { quitado: false, motivo: 'foto' };

  // Balde desde los bordes.
  const esFondo = new Uint8Array(w * h);
  const pila = new Int32Array(w * h);
  let n = 0;
  for (const i of borde) if (!esFondo[i] && distancia(i) < PARECIDO) { esFondo[i] = 1; pila[n++] = i; }
  while (n) {
    const i = pila[--n];
    const x = i % w;
    const vecinos = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
    for (const j of vecinos) {
      if (j < 0 || j >= w * h || esFondo[j] || distancia(j) >= PARECIDO) continue;
      esFondo[j] = 1;
      pila[n++] = j;
    }
  }

  // Borde suave: lo que toca el fondo y se le parece un poco queda medio transparente (si no, queda serruchado).
  const alfa = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i++) {
    if (esFondo[i]) continue;
    const x = i % w;
    const tocaFondo = (x > 0 && esFondo[i - 1]) || (x < w - 1 && esFondo[i + 1]) || (i >= w && esFondo[i - w]) || (i < w * (h - 1) && esFondo[i + w]);
    alfa[i] = tocaFondo ? Math.min(255, Math.round((255 * (distancia(i) - PARECIDO)) / PARECIDO)) : 255;
  }
  for (let i = 0; i < w * h; i++) data[i * 4 + 3] = esFondo[i] ? 0 : Math.min(data[i * 4 + 3], alfa[i]);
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
