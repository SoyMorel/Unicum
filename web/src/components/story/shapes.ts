// Figuras que dibujan las partículas (en contorno, como una constelación).
// Cada figura es un dibujo vectorial (SVG): las partículas se reparten a lo largo de sus líneas.
export type Shape = {
  width: number;
  height: number;
  // weight: cuántas partículas recibe esa línea en proporción a su largo (los detalles, menos que el contorno).
  paths: { d: string; weight?: number }[];
};

// Remera de cuello redondo vista de frente, con los detalles de una remera real.
export const TEE: Shape = {
  width: 400,
  height: 440,
  paths: [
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
    // Pliegues suaves de la tela.
    { d: 'M120 200 C134 240 134 280 124 320', weight: 0.35 },
    { d: 'M282 190 C270 230 274 270 284 310', weight: 0.35 },
  ],
};

const SVG_NS = 'http://www.w3.org/2000/svg';

// Reparte `count` puntos a lo largo de las líneas de la figura (en las coordenadas del dibujo).
export function samplePoints(shape: Shape, count: number): [number, number][] {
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
    const k = Math.max(2, Math.round((count * line.share) / total));
    for (let j = 0; j < k; j++) {
      const pt = line.el.getPointAtLength((line.length * (j + 0.5)) / k);
      points.push([pt.x, pt.y]);
    }
  }
  svg.remove();
  // Ajuste fino a la cantidad exacta (por el redondeo).
  while (points.length > count) points.splice(Math.floor(Math.random() * points.length), 1);
  while (points.length < count) {
    const [x, y] = points[Math.floor(Math.random() * points.length)];
    points.push([x + (Math.random() - 0.5) * 3, y + (Math.random() - 0.5) * 3]);
  }
  return points;
}

// Rellena la figura: puntos repartidos parejo por toda la superficie (una grilla con un poco de azar, para que no
// se vea cuadriculada) y una parte en el borde para que la silueta se lea nítida.
export function sampleFilled(shape: Shape, count: number, edgeShare = 0.3): [number, number][] {
  const edgeCount = Math.round(count * edgeShare);
  const fillCount = count - edgeCount;
  const outline = new Path2D(shape.paths[0].d);
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return samplePoints(shape, count);
  const inside = (x: number, y: number) => ctx.isPointInPath(outline, x, y);
  // Qué parte del recuadro ocupa la remera → separación de la grilla para que entren `fillCount` puntos.
  let hits = 0;
  const probes = 4000;
  for (let i = 0; i < probes; i++) if (inside(Math.random() * shape.width, Math.random() * shape.height)) hits++;
  const area = (hits / probes) * shape.width * shape.height;
  const step = Math.sqrt(area / fillCount);
  const fill: [number, number][] = [];
  for (let y = step / 2; y < shape.height; y += step) {
    for (let x = step / 2; x < shape.width; x += step) {
      const px = x + (Math.random() - 0.5) * step * 0.8;
      const py = y + (Math.random() - 0.5) * step * 0.8;
      if (inside(px, py)) fill.push([px, py]);
    }
  }
  while (fill.length > fillCount) fill.splice(Math.floor(Math.random() * fill.length), 1);
  while (fill.length < fillCount) {
    const px = Math.random() * shape.width;
    const py = Math.random() * shape.height;
    if (inside(px, py)) fill.push([px, py]);
  }
  // El borde: solo el contorno y el cuello (los detalles finos se pierden dentro del relleno).
  const edge = samplePoints({ ...shape, paths: shape.paths.slice(0, 2) }, edgeCount);
  return [...edge, ...fill];
}
