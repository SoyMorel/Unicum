// Manchas de pintura estilo grafiti para la pantalla de carga (bitácora 43). Cada mancha es una nube de partículas que
// sale disparada como un aerosol y se asienta; la azul chorrea. De fondo, unas pocas partículas flotan. Todo en un
// canvas 2D: cuando las manchas se asientan se guardan en una imagen y cada cuadro solo dibuja los chorreados y lo que
// flota (liviano).

type Mancha = { x: number; y: number; r: number; color: string; niebla: number; puntos: number; t: number; chorros: number };
type Punto = { x: number; y: number; sx: number; sy: number; s: number; a: number; t: number; dur: number; color: string };
type Chorro = { x: number; y: number; largo: number; ancho: number; t: number; color: string };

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
const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export function pintarGrafiti(canvas: HTMLCanvasElement, marca: HTMLElement, inicio: number, vivo: () => boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.scale(dpr, dpr);

  const caja = marca.getBoundingClientRect();
  const cx = caja.left + caja.width / 2, cy = caja.top + caja.height * 0.75;
  const u = caja.width * 1.15;

  const puntos: Punto[] = [];
  const chorros: Chorro[] = [];
  for (const m of MANCHAS) {
    const mx = cx + m.x * u, my = cy + m.y * u, R = m.r * u;
    const k = u / 300; // los tamaños crecen con el logo
    for (let i = 0; i < m.puntos; i++) {
      const ang = Math.random() * Math.PI * 2;
      // Tres tipos, como el aerosol de verdad: el centro tapado de pintura (manchones grandes y opacos), el cuerpo
      // (puntos medianos) y el rociado de los bordes (puntitos sueltos lejos).
      const tipo = Math.random();
      const centro = tipo < 0.22, rociado = tipo > 0.8;
      const d = (centro ? Math.min(0.55, gauss() * 0.22) : rociado ? azar(0.7, 1.6) : Math.min(1.1, gauss() * 0.38)) * R;
      puntos.push({
        x: mx + Math.cos(ang) * d, y: my + Math.sin(ang) * d,
        // Sale desde la boquilla del aerosol (un costado de la mancha) y vuela a su lugar.
        sx: mx - R * 0.9, sy: my + azar(-0.3, 0.3) * R,
        s: (centro ? azar(5, 11) : rociado ? azar(0.5, 1.6) : azar(1, 3.2)) * k,
        a: centro ? azar(0.35, 0.6) : rociado ? azar(0.5, 0.95) : azar(0.55, 0.95),
        t: m.t + azar(0, 0.22), dur: azar(0.28, 0.5), color: m.color,
      });
    }
    for (let i = 0; i < m.chorros; i++) {
      chorros.push({ x: mx + azar(-0.55, 0.45) * R, y: my + R * azar(0.1, 0.35), largo: R * azar(0.5, 0.95), ancho: azar(6, 12) * k, t: m.t + 0.4 + i * 0.07, color: m.color });
    }
  }
  const flotan = Array.from({ length: 70 }, () => ({
    x: Math.random() * W, y: Math.random() * H, s: azar(0.6, 2.2), vx: azar(-8, 8), vy: azar(-14, -3),
    a: azar(0.15, 0.45), color: FLOTAN[Math.floor(Math.random() * FLOTAN.length)],
  }));

  // La niebla de cada mancha (el halo suave del aerosol), con un degradé circular.
  const niebla = (m: Mancha, p: number) => {
    const mx = cx + m.x * u, my = cy + m.y * u, R = m.r * u * (0.4 + 0.75 * p);
    const g = ctx.createRadialGradient(mx, my, 0, mx, my, R * 1.25);
    g.addColorStop(0, m.color + Math.round(m.niebla * 255 * p).toString(16).padStart(2, '0'));
    g.addColorStop(1, m.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, R * 1.25, 0, Math.PI * 2);
    ctx.fill();
  };

  // Cuando todas las manchas se asentaron, se guardan en una imagen (no se recalculan más).
  let guardado: HTMLCanvasElement | null = null;
  const FIN_MANCHAS = 1.25;

  const cuadro = (ahora: number) => {
    if (!vivo()) return;
    const t = (ahora - inicio) / 1000;
    ctx.clearRect(0, 0, W, H);

    if (guardado) ctx.drawImage(guardado, 0, 0, W, H);
    else {
      for (const m of MANCHAS) niebla(m, easeOut((t - m.t) / 0.6));
      for (const p of puntos) {
        const k = easeOut((t - p.t) / p.dur);
        if (k <= 0) continue;
        ctx.globalAlpha = p.a * Math.min(1, k * 1.6);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.sx + (p.x - p.sx) * k, p.sy + (p.y - p.sy) * k, p.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (t > FIN_MANCHAS) {
        guardado = document.createElement('canvas');
        guardado.width = canvas.width;
        guardado.height = canvas.height;
        guardado.getContext('2d')!.drawImage(canvas, 0, 0);
      }
    }

    // Chorreados: la pintura baja despacio y termina en una gota.
    for (const c of chorros) {
      const k = easeOut((t - c.t) / 1.1);
      if (k <= 0) continue;
      const largo = c.largo * k;
      ctx.fillStyle = c.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(c.x - c.ancho / 2, c.y);
      ctx.lineTo(c.x - c.ancho * 0.35, c.y + largo);
      ctx.lineTo(c.x + c.ancho * 0.35, c.y + largo);
      ctx.lineTo(c.x + c.ancho / 2, c.y);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(c.x, c.y + largo, c.ancho * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    // Partículas que flotan de fondo.
    for (const f of flotan) {
      f.x += f.vx / 60; f.y += f.vy / 60;
      if (f.y < -5) { f.y = H + 5; f.x = Math.random() * W; }
      ctx.globalAlpha = f.a * Math.min(1, t / 0.6);
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(cuadro);
  };
  requestAnimationFrame(cuadro);
}
