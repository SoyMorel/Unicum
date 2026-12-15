// Manchas de pintura estilo grafiti para la pantalla de carga (bitácoras 43 y 44). Cada mancha es una nube de
// partículas de aerosol: el centro tapado de pintura, el cuerpo y el rociado de los bordes; la azul y la rosa chorrean.
//
// Liviana (bitácora 44): antes se repintaban ~4.000 partículas en cada cuadro sobre un lienzo del tamaño de la pantalla
// y en una compu común iba a 4-9 cuadros por segundo. Ahora cada mancha se pinta UNA vez en su propio lienzo chico y lo
// que se anima (con CSS) es solo su posición, tamaño y transparencia: eso lo hace la placa de video, sin trabarse
// aunque la página de atrás esté cargando.

type Mancha = { x: number; y: number; r: number; color: string; niebla: number; puntos: number; t: number; chorros: number };

// Posición y tamaño en proporción al ancho de la U (como en el logo: violeta abajo a la izquierda, azul con chorreados
// arriba a la izquierda, verde agua arriba, rosa a la derecha y azul oscuro abajo a la derecha).
const MANCHAS: Mancha[] = [
  { x: -0.78, y: 0.42, r: 0.72, color: '#b07cff', niebla: 0.6, puntos: 1100, t: 0.0, chorros: 0 },
  { x: -0.6, y: -0.4, r: 0.38, color: '#2f4fd8', niebla: 0.55, puntos: 650, t: 0.1, chorros: 5 },
  { x: 0.0, y: -0.74, r: 0.42, color: '#4f9a96', niebla: 0.5, puntos: 600, t: 0.2, chorros: 0 },
  // Más arriba y a la derecha, con chorros cortos: así no cae pintura sobre la palabra UNICUM.
  { x: 0.95, y: -0.36, r: 0.5, color: '#e0216e', niebla: 0.42, puntos: 900, t: 0.3, chorros: 3 },
  { x: 0.7, y: 0.58, r: 0.44, color: '#1f55b0', niebla: 0.5, puntos: 650, t: 0.4, chorros: 0 },
];
const FLOTAN = ['#b98cff', '#e0216e', '#2f8bff', '#4f9a96', '#ffffff'];

const azar = (a: number, b: number) => a + Math.random() * (b - a);
// Distribución de aerosol: muchos puntos en el centro y cada vez menos hacia afuera.
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-6));

function lienzo(w: number, h: number, dpr: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  c.style.width = `${w}px`;
  c.style.height = `${h}px`;
  const ctx = c.getContext('2d')!;
  ctx.scale(dpr, dpr);
  return { c, ctx };
}

// Pinta una mancha entera (una sola vez). "rocio": solo los puntitos sueltos de afuera, que llegan volando un poco
// después (es lo que da la sensación de aerosol).
function pintarMancha(m: Mancha, R: number, k: number, dpr: number, rocio: boolean) {
  const lado = R * 3.4;
  const { c, ctx } = lienzo(lado, lado, dpr);
  const o = lado / 2;
  if (!rocio) {
    const g = ctx.createRadialGradient(o, o, 0, o, o, R * 1.25);
    g.addColorStop(0, m.color + Math.round(m.niebla * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, m.color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, lado, lado);
  }
  ctx.fillStyle = m.color;
  const n = rocio ? Math.round(m.puntos * 0.25) : m.puntos;
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const tipo = rocio ? 1 : Math.random();
    const centro = tipo < 0.22, suelto = tipo > 0.8;
    const d = (centro ? Math.min(0.55, gauss() * 0.22) : suelto ? azar(0.7, 1.6) : Math.min(1.1, gauss() * 0.38)) * R;
    ctx.globalAlpha = centro ? azar(0.35, 0.6) : suelto ? azar(0.5, 0.95) : azar(0.55, 0.95);
    ctx.beginPath();
    ctx.arc(o + Math.cos(ang) * d, o + Math.sin(ang) * d, (centro ? azar(5, 11) : suelto ? azar(0.5, 1.6) : azar(1, 3.2)) * k, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

export function armarGrafiti(capa: HTMLElement, marca: HTMLElement, inicio: number) {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  const caja = marca.getBoundingClientRect();
  const cx = caja.left + caja.width / 2, cy = caja.top + caja.height * 0.75;
  const u = caja.width * 1.15;
  const k = u / 300; // los tamaños crecen con el logo
  // Las animaciones van con el reloj de la página: se sincronizan con lo que ya pasó desde que empezó.
  const ya = (performance.now() - inicio) / 1000;
  const demora = (t: number) => `${(t - ya).toFixed(3)}s`;
  const piezas = document.createDocumentFragment();

  // Partículas que flotan de fondo: un solo lienzo liviano (a media resolución: son puntitos suaves) que sube despacio.
  const { c: fondo, ctx } = lienzo(W, H, 0.5);
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = azar(0.15, 0.45);
    ctx.fillStyle = FLOTAN[Math.floor(Math.random() * FLOTAN.length)];
    ctx.beginPath();
    ctx.arc(Math.random() * W, Math.random() * H, azar(1, 2.6), 0, Math.PI * 2);
    ctx.fill();
  }
  fondo.className = 'pl__flotan';
  piezas.appendChild(fondo);

  for (const m of MANCHAS) {
    const mx = cx + m.x * u, my = cy + m.y * u, R = m.r * u;
    for (const rocio of [false, true]) {
      const c = pintarMancha(m, R, k, dpr, rocio);
      c.className = rocio ? 'pl__rocio' : 'pl__mancha';
      c.style.left = `${mx - R * 1.7}px`;
      c.style.top = `${my - R * 1.7}px`;
      c.style.animationDelay = demora(m.t + (rocio ? 0.08 : 0));
      piezas.appendChild(c);
    }
    for (let i = 0; i < m.chorros; i++) {
      const largo = R * azar(0.5, 0.95), ancho = azar(6, 12) * k;
      const tubo = document.createElement('span');
      tubo.className = 'pl__chorro';
      tubo.style.cssText = `left:${mx + azar(-0.55, 0.45) * R - ancho / 2}px;top:${my + R * azar(0.1, 0.35)}px;width:${ancho}px;height:${largo + ancho}px`;
      const pintura = document.createElement('i');
      pintura.style.cssText = `background:${m.color};animation-delay:${demora(m.t + 0.4 + i * 0.07)}`;
      tubo.appendChild(pintura);
      piezas.appendChild(tubo);
    }
  }
  capa.appendChild(piezas);
}
