// Figuras que dibujan las partículas (en contorno, como una constelación).
// Cada figura es un dibujo vectorial (SVG): las partículas se reparten a lo largo de sus líneas.
// También puede llevar textos: las partículas rellenan las letras.
export type Shape = {
  width: number;
  height: number;
  // weight: cuántas partículas recibe esa línea en proporción a su largo (los detalles, menos que el contorno).
  paths: { d: string; weight?: number }[];
  // share: qué parte de las partículas de la figura va al texto. x, y: centro del texto. maxWidth: ancho máximo.
  texts?: { value: string; x: number; y: number; size: number; maxWidth: number; share: number }[];
};

// Remera de cuello redondo vista de frente, con los detalles de una remera real.
const TEE_PATHS: Shape['paths'] = [
  // Contorno: cuello con caída, hombros apenas inclinados, mangas en diagonal con puño en ángulo,
  // axilas, costados casi rectos (apenas entallados) y ruedo levemente curvo.
  {
    d: 'M152 42 C168 70 232 70 248 42 L312 68 C340 78 368 112 386 152 L352 182 C344 166 338 152 330 138 '
      + 'C326 220 326 320 332 398 C280 404 120 404 68 398 C74 320 74 220 70 138 C62 152 56 166 48 182 '
      + 'L14 152 C32 112 60 78 88 68 Z',
  },
  // Ribete del cuello (borde interno) y la parte de atrás del cuello que asoma.
  { d: 'M154 48 C170 82 230 82 246 48', weight: 0.9 },
  { d: 'M158 44 C178 34 222 34 242 44', weight: 0.6 },
  // Costuras de la sisa (donde se une la manga).
  { d: 'M88 68 C82 92 76 116 70 138', weight: 0.5 },
  { d: 'M312 68 C318 92 324 116 330 138', weight: 0.5 },
  // Dobladillo de las mangas y del ruedo.
  { d: 'M21 142 L55 172', weight: 0.6 },
  { d: 'M379 142 L345 172', weight: 0.6 },
  { d: 'M70 384 C122 390 278 390 330 384', weight: 0.5 },
];

export const TEE: Shape = { width: 400, height: 440, paths: TEE_PATHS };

// La misma remera con "TU IDEA" en el pecho: el diseño ya puesto en la prenda.
export const TEE_IDEA: Shape = {
  ...TEE,
  texts: [{ value: 'TU IDEA', x: 200, y: 222, size: 110, maxWidth: 196, share: 0.5 }],
};

// Paso 1: la lamparita de la idea (con sus rayos de luz), un hilo que las une y el ícono de WhatsApp (sin flechas:
// pedido del dueño, bitácora 27).
const rays = [-150, -115, -90, -65, -30].map((deg) => {
  const a = (deg * Math.PI) / 180;
  const [cx, cy] = [150, 128];
  const p = (r: number) => `${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  return { d: `M${p(104)} L${p(138)}`, weight: 1.3 };
});

export const IDEA: Shape = {
  width: 900,
  height: 340,
  paths: [
    // Lamparita: vidrio redondo que se angosta hacia la rosca.
    { d: 'M118 238 C118 206 66 186 66 128 A84 84 0 1 1 234 128 C234 186 182 206 182 238 Z' },
    // Rosca y punta.
    { d: 'M120 256 L180 256', weight: 0.9 },
    { d: 'M124 276 L176 276', weight: 0.9 },
    { d: 'M134 294 C142 308 158 308 166 294', weight: 0.9 },
    // Filamento encendido.
    { d: 'M128 206 L128 168 L140 148 L150 168 L160 148 L172 168 L172 206', weight: 1.1 },
    // Rayos de luz.
    ...rays,
    // Hilo que une la idea con WhatsApp.
    { d: 'M300 170 C390 136 500 136 590 166', weight: 1.1 },
    // Ícono de WhatsApp: globo de diálogo redondo con la colita abajo a la izquierda…
    { d: 'M689 241 A100 100 0 1 1 726 264 L666 276 Z' },
    // …y el tubo del teléfono adentro.
    {
      d: 'M722 128 C716 134 712 146 718 160 C730 190 752 212 782 224 C796 230 808 226 814 220 L818 210 '
        + 'C819 206 817 203 814 201 L796 192 C792 190 788 191 786 194 L780 202 C766 196 750 180 744 166 '
        + 'L752 160 C755 158 756 154 754 150 L746 132 C744 128 740 127 736 128 Z',
      weight: 1.4,
    },
  ],
};

const SVG_NS = 'http://www.w3.org/2000/svg';

// Reparte `count` puntos a lo largo de las líneas (y dentro de los textos) de la figura, en las coordenadas del dibujo.
// El tercer número dice si el punto es de un texto (1) o de una línea (0): las letras van con puntos más finos.
export function samplePoints(shape: Shape, count: number): [number, number, number][] {
  const textPoints: [number, number][] = [];
  for (const t of shape.texts ?? []) textPoints.push(...sampleText(t, Math.round(count * t.share)));
  const lineCount = count - textPoints.length;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  document.body.appendChild(svg);
  const lines = shape.paths.map((p) => {
    const el = document.createElementNS(SVG_NS, 'path');
    el.setAttribute('d', p.d);
    svg.appendChild(el);
    const length = el.getTotalLength();
    return { el, length, share: length * (p.weight ?? 1) };
  });
  const total = lines.reduce((sum, l) => sum + l.share, 0);
  const points: [number, number][] = [];
  for (const line of lines) {
    const k = Math.max(2, Math.round((lineCount * line.share) / total));
    for (let j = 0; j < k; j++) {
      const pt = line.el.getPointAtLength((line.length * (j + 0.5)) / k);
      points.push([pt.x, pt.y]);
    }
  }
  svg.remove();
  // Ajuste fino a la cantidad exacta (por el redondeo).
  while (points.length > lineCount) points.splice(Math.floor(Math.random() * points.length), 1);
  while (points.length < lineCount) {
    const [x, y] = points[Math.floor(Math.random() * points.length)];
    points.push([x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3]);
  }
  return [...points.map(([x, y]): [number, number, number] => [x, y, 0]), ...textPoints.map(([x, y]): [number, number, number] => [x, y, 1])];
}

// Letras rellenas de puntos: se escribe el texto en un lienzo invisible y se toman puntos parejos de donde hay tinta.
function sampleText(t: NonNullable<Shape['texts']>[number], count: number): [number, number][] {
  const scale = 3;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || count <= 0) return [];
  const font = (size: number) => `${size * scale}px "Bebas Neue", Impact, sans-serif`;
  // Aire entre letras para que, hechas de puntos, no se peguen (bitácora 35: "TU IDEA" se leía borroso). Se mide con
  // el aire puesto: si no, la palabra quedaba más ancha que el lienzo y se cortaban la primera y la última letra.
  const spacing = 0.1;
  ctx.font = font(t.size);
  ctx.letterSpacing = `${Math.round(t.size * scale * spacing)}px`;
  const size = Math.min(t.size, (t.size * t.maxWidth) / Math.max(1, ctx.measureText(t.value).width / scale));
  canvas.width = Math.ceil(t.maxWidth * scale * 1.15);
  canvas.height = Math.ceil(size * scale * 1.3);
  ctx.font = font(size);
  ctx.letterSpacing = `${Math.round(size * scale * spacing)}px`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(t.value, canvas.width / 2, canvas.height / 2);
  // Letras un poco más gruesas: entran más puntos en cada trazo y la palabra se lee clara.
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = size * scale * 0.05;
  ctx.lineJoin = 'round';
  ctx.strokeText(t.value, canvas.width / 2, canvas.height / 2);
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const ink = (x: number, y: number) => data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 128;
  let inkCount = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) inkCount++;
  if (!inkCount) return [];
  // Grilla con un poco de azar, del tamaño justo para que entren `count` puntos.
  const step = Math.sqrt(inkCount / count);
  const pts: [number, number][] = [];
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      // Poco azar: con mucho, los bordes de las letras quedaban desparejos.
      const px = Math.min(width - 1, Math.max(0, x + (Math.random() - 0.5) * step * 0.3));
      const py = Math.min(height - 1, Math.max(0, y + (Math.random() - 0.5) * step * 0.3));
      if (ink(px, py)) pts.push([px, py]);
    }
  }
  while (pts.length > count) pts.splice(Math.floor(Math.random() * pts.length), 1);
  while (pts.length < count && pts.length) pts.push(pts[Math.floor(Math.random() * pts.length)]);
  // De píxeles del lienzo a coordenadas del dibujo.
  return pts.map(([x, y]) => [t.x + (x - width / 2) / scale, t.y + (y - height / 2) / scale]);
}

// Paso 4 ("La hacemos y es tuya"): un regalo con su moño, la prenda lista para la persona.
export const GIFT: Shape = {
  width: 360,
  height: 340,
  paths: [
    // Caja y tapa.
    { d: 'M62 156 L298 156 L298 322 L62 322 Z' },
    { d: 'M44 112 L316 112 L316 156 L44 156 Z' },
    // Cinta.
    { d: 'M180 112 L180 322', weight: 0.9 },
    // Moño: dos lazos.
    { d: 'M180 112 C150 52 88 56 106 96 C118 118 160 114 180 112', weight: 1 },
    { d: 'M180 112 C210 52 272 56 254 96 C242 118 200 114 180 112', weight: 1 },
  ],
};
