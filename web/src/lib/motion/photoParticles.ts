// Fotos hechas de partículas: cada foto se lee en una grilla chica (ej. 140 × 175) y cada celda pasa a ser un
// punto de luz con el color de ese pedacito de la foto. Al cambiar de foto, cada punto sale volando, cambia de
// color y vuelve a su lugar (cada uno a su tiempo, como una ola). El mouse los aparta.
// Se dibuja con WebGL (ogl): miles de puntos cuestan lo mismo que uno. Se pausa cuando no se ve.
import { Geometry, Mesh, Program, Renderer } from 'ogl';

export type PhotoParticlesOptions = {
  canvasHost: HTMLElement; // dónde va el lienzo (ocupa todo este elemento)
  frame: HTMLElement; // el recuadro donde se forma la foto
  sources: string[]; // fotos chicas (una por rubro)
  palette: string[]; // colores de la marca para los puntos que vuelan
  small: boolean; // celular: menos puntos y 30 cuadros por segundo
  // Táctil (sin lupa): la foto real nítida va arriba al terminar de formarse. Los puntos solo arman cada cambio, así
  // alcanzan muchos menos; formada la foto, se apagan y unos pocos quedan alrededor como un aura.
  sharp?: boolean;
  // Se llama en cada cuadro con lo que se está mostrando (para sincronizar la foto real que aparece debajo).
  // settle: 0 = la foto es de puntos, 1 = quieta y formada (con sharp, ahí va la foto nítida).
  onFrame?: (f: number, intro: number, settle: number) => void;
  // El navegador se quedó sin 3D (pasa en iPhone al volver de otra app): quien lo usa vuelve a su versión sin 3D.
  onLost?: () => void;
};

export type PhotoParticles = {
  // f: posición continua entre fotos (0 = primera, 1.5 = mitad de camino entre la 2ª y la 3ª…).
  // intro: 0 = nube desarmada, 1 = foto formada.
  // goal: la foto a la que se va (la foto nítida nace solo ahí, no al pasar por las del medio).
  set: (f: number, intro: number, goal?: number) => void;
  destroy: () => void;
  // Una máscara por foto (imagen PNG): sin el fondo liso y con el mismo borde de nube que los puntos.
  // Sirve para que la foto real que aparece debajo tenga exactamente la misma forma.
  masks: string[];
};

const vertex = /* glsl */ `
  attribute vec2 grid;
  attribute vec4 random;
  attribute vec4 colA;
  attribute vec4 colB;
  attribute vec3 brand;
  uniform vec2 uRes;
  uniform vec4 uRect;
  uniform float uMix;
  uniform float uIntro;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uCell;
  uniform float uDpr;
  uniform float uSettle;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vFly;

  void main() {
    // Cada punto cambia de foto a su tiempo (ola de izquierda a derecha con algo de azar).
    float delay = random.x * 0.45 + grid.x * 0.25;
    float m = smoothstep(0.0, 1.0, clamp(uMix * 1.7 - delay, 0.0, 1.0));
    float intro = smoothstep(0.0, 1.0, clamp(uIntro * 1.6 - random.y * 0.6, 0.0, 1.0));
    // Cuánto está "volando": en el medio del cambio, o antes de que la foto se forme.
    float fly = max(sin(m * 3.14159), 1.0 - intro);

    vec2 home = uRect.xy + grid * uRect.zw;
    float ang = random.z * 6.2832 + uTime * (0.15 + random.w * 0.25);
    float dist = (0.25 + random.w) * max(uRes.x, uRes.y) * 0.42;
    vec2 away = home + vec2(cos(ang), sin(ang)) * dist * fly;
    // Respira apenas cuando está formada; ondula más cuando vuela.
    away += vec2(sin(uTime * 1.3 + random.x * 40.0), cos(uTime * 1.1 + random.y * 40.0)) * mix(0.2, 14.0, fly);

    // El mouse aparta los puntos.
    vec2 d = away - uMouse;
    float r = 150.0;
    float push = pow(max(0.0, 1.0 - length(d) / r), 2.0) * 70.0;
    away += normalize(d + 0.0001) * push;

    // Se aclara la foto (las fotos de prendas suelen ser oscuras y sobre el fondo negro se pierden).
    vec4 src = mix(colA, colB, m);
    // Se aclara apenas y se le da un poco más de color, sin lavar el contraste (si no, la foto no se reconoce).
    vec3 col = pow(src.rgb, vec3(0.85)) * 1.08;
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = clamp(mix(vec3(lum), col, 1.15), 0.0, 1.0);
    // Mientras vuela toma los colores de la marca (violeta, azul, magenta).
    vColor = mix(col, brand, fly * 0.75);
    // Los puntos oscuros casi no se ven: la foto parece hecha de luz y no queda un recuadro marcado.
    // src.a: cuánto es "prenda" y no fondo liso (se calcula al leer la foto): el fondo no se dibuja.
    // Bordes desparejos y suaves (como una nube): la foto nunca se ve como un recuadro.
    vec2 q = (grid - 0.5) * 2.0;
    float edge = 1.0 - smoothstep(0.8, 1.06, length(q * vec2(1.0, 0.92)) + (random.x - 0.5) * 0.18);
    // Formada, cada punto se ve casi entero (también los oscuros): así se distinguen las formas de la prenda.
    // Volando solo se ve 1 de cada 14 puntos: así la nube tiene la misma densidad que el cielo de la apertura.
    float keep = step(fract(random.x * 7.13 + random.z * 3.7), 0.07);
    vAlpha = mix(src.a * edge * mix(0.6, 1.0, smoothstep(0.0, 0.3, lum)), 0.75 * keep, fly);
    vFly = fly;
    // Puntos que se tocan entre sí (foto densa); los claros apenas más grandes, como una trama.
    float size = uCell * mix(1.05, 1.45, pow(min(lum, 1.0), 0.8));
    gl_PointSize = mix(size, uCell * (0.5 + random.x * 0.7), fly) * uDpr;

    // Foto nítida encima (celular): los puntos de la foto se apagan y los de "keep" salen a rodearla, girando lento
    // apenas por fuera del borde (un aura con los colores de la marca).
    if (uSettle > 0.0) {
      float spin = sign(random.y - 0.5) * (0.03 + random.w * 0.05);
      float a2 = random.z * 6.2832 + uTime * spin;
      vec2 dir = vec2(cos(a2), sin(a2));
      vec2 hs = uRect.zw * 0.5;
      float t = min(hs.x / max(abs(dir.x), 0.001), hs.y / max(abs(dir.y), 0.001));
      vec2 ring = uRect.xy + hs + dir * (t + uCell * (1.5 + random.w * 6.0));
      ring += vec2(sin(uTime * 0.9 + random.x * 30.0), cos(uTime * 0.8 + random.y * 30.0)) * 3.0;
      float h = uSettle * keep;
      away = mix(away, ring, h);
      vColor = mix(vColor, brand, h);
      vAlpha = mix(vAlpha, 0.7 * keep, uSettle);
      vFly = max(vFly, h);
      gl_PointSize = mix(gl_PointSize, uCell * (0.6 + random.x * 0.6) * uDpr, h);
    }
    gl_Position = vec4(away.x / uRes.x * 2.0 - 1.0, 1.0 - away.y / uRes.y * 2.0, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision mediump float;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vFly;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    // Formada: puntos más definidos. Volando: más suaves, como chispas.
    float a = smoothstep(0.5, mix(0.44, 0.3, vFly), d);
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

// Lee una foto en una grilla de cols × rows (recortada como object-fit: cover) → colores 0..1.
const sample = (img: HTMLImageElement, cols: number, rows: number): Float32Array => {
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;
  ctx.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
  const data = ctx.getImageData(0, 0, cols, rows).data;
  // Color del fondo: el promedio del borde de la foto (en fotos de producto suele ser liso: blanco, negro, gris).
  const bg = [0, 0, 0];
  let nb = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (x > 1 && y > 1 && x < cols - 2 && y < rows - 2) continue;
      const i = (y * cols + x) * 4;
      bg[0] += data[i]; bg[1] += data[i + 1]; bg[2] += data[i + 2]; nb++;
    }
  }
  bg.forEach((_, c) => (bg[c] /= nb));
  // Qué tan parejo es el borde: si es una foto con fondo variado (paisaje, gente), no se recorta nada.
  let spread = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (x > 1 && y > 1 && x < cols - 2 && y < rows - 2) continue;
      const i = (y * cols + x) * 4;
      spread += Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]);
    }
  }
  const flat = spread / nb < 55;
  const out = new Float32Array(cols * rows * 4);
  for (let i = 0; i < cols * rows; i++) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const dist = Math.hypot(r - bg[0], g - bg[1], b - bg[2]) / 255;
    // 0 = igual al fondo (no se dibuja), 1 = claramente parte de la prenda. Borde suave.
    const t = Math.min(1, Math.max(0, (dist - 0.07) / 0.18));
    out.set([r / 255, g / 255, b / 255, flat ? t * t * (3 - 2 * t) : 1], i * 4);
  }
  return out;
};

// Máscara de una foto: blanco donde hay prenda, transparente en el fondo liso y en el borde de nube.
const makeMask = (photo: Float32Array, cols: number, rows: number): string => {
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(cols, rows);
  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++, i++) {
      const qx = ((x + 0.5) / cols - 0.5) * 2;
      const qy = ((y + 0.5) / rows - 0.5) * 2 * 0.92;
      const t = Math.min(1, Math.max(0, (Math.hypot(qx, qy) - 0.8) / 0.26));
      const edge = 1 - t * t * (3 - 2 * t);
      img.data.set([255, 255, 255, Math.round(photo[i * 4 + 3] * edge * 255)], i * 4);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
};

// Para un rubro sin foto: su nombre en letras grandes, pintado con los colores de la marca sobre fondo oscuro
// (4:5, como las fotos). Las partículas lo leen como a cualquier foto y arman la palabra.
export async function wordImage(text: string, palette: string[]): Promise<string> {
  const w = 320, h = 400;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0c0618';
  ctx.fillRect(0, 0, w, h);
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
  try { await document.fonts.load(`200px ${family}`); } catch { /* sin la fuente, la del sistema */ }
  const words = text.toLocaleUpperCase('es-AR').split(/\s+/).filter(Boolean);
  let size = 200;
  ctx.font = `${size}px ${family}`;
  const widest = Math.max(...words.map((word) => ctx.measureText(word).width), 1);
  size = Math.min(size * (w * 0.86) / widest, (h * 0.8) / (words.length * 0.92));
  ctx.font = `${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const grad = ctx.createLinearGradient(0, h * 0.25, w, h * 0.75);
  const colors = palette.length ? palette : ['#ffffff'];
  colors.forEach((col, i) => grad.addColorStop(colors.length === 1 ? 0 : i / (colors.length - 1), col));
  ctx.fillStyle = grad;
  const line = size * 0.92;
  words.forEach((word, i) => ctx.fillText(word, w / 2, h / 2 + (i - (words.length - 1) / 2) * line));
  return c.toDataURL('image/png');
}

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

// Devuelve null si el navegador no tiene WebGL (queda la foto común).
export async function createPhotoParticles(o: PhotoParticlesOptions): Promise<PhotoParticles | null> {
  // Más puntos = foto de puntos más nítida. Con la foto real encima (sharp) alcanzan muchos menos (~60 % menos).
  const cols = o.sharp ? 72 : o.small ? 110 : 170;
  const rows = Math.round(cols * 1.25); // fotos 4:5
  const n = cols * rows;

  let photos: Float32Array[];
  try {
    photos = (await Promise.all(o.sources.map(load))).map((img) => sample(img, cols, rows));
  } catch {
    return null;
  }

  // Bitácora 46: hasta 1,25x (antes 2x en compu): los puntos son suaves y no se nota; es mucho menos trabajo.
  const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  let renderer: Renderer;
  try {
    renderer = new Renderer({ dpr, alpha: true, depth: false, antialias: false });
  } catch {
    return null;
  }
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  o.canvasHost.appendChild(gl.canvas);

  const grid = new Float32Array(n * 2);
  const random = new Float32Array(n * 4);
  const brand = new Float32Array(n * 3);
  const pal = o.palette.map(hexToRgb);
  for (let y = 0, i = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++, i++) {
      grid.set([(x + 0.5) / cols, (y + 0.5) / rows], i * 2);
      random.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
      brand.set(pal[Math.floor(Math.random() * pal.length)], i * 3);
    }
  }
  const geometry = new Geometry(gl, {
    grid: { size: 2, data: grid },
    random: { size: 4, data: random },
    colA: { size: 4, data: photos[0].slice() },
    colB: { size: 4, data: photos[Math.min(1, photos.length - 1)].slice() },
    brand: { size: 3, data: brand },
  });
  const program = new Program(gl, {
    vertex,
    fragment,
    transparent: true,
    depthTest: false,
    uniforms: {
      uRes: { value: [1, 1] },
      uRect: { value: [0, 0, 1, 1] },
      uMix: { value: 0 },
      uIntro: { value: 0 },
      uTime: { value: 0 },
      uMouse: { value: [-9999, -9999] },
      uCell: { value: 4 },
      uDpr: { value: dpr },
      uSettle: { value: 0 },
    },
  });
  const mesh = new Mesh(gl, { mode: gl.POINTS, geometry, program });

  const resize = () => {
    const host = o.canvasHost.getBoundingClientRect();
    const fr = o.frame.getBoundingClientRect();
    renderer.setSize(host.width, host.height);
    program.uniforms.uRes.value = [host.width, host.height];
    program.uniforms.uRect.value = [fr.left - host.left, fr.top - host.top, fr.width, fr.height];
    program.uniforms.uCell.value = fr.width / cols;
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(o.canvasHost);
  ro.observe(o.frame);

  // Mouse en coordenadas del lienzo; se suaviza para que los puntos no salten.
  const mouse = { x: -9999, y: -9999 };
  const pointer = { x: -9999, y: -9999 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return; // con el dedo no: solo aparta puntos el mouse
    const r = o.canvasHost.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    if (pointer.x < -9000) Object.assign(pointer, mouse);
  };
  const onLeave = () => { mouse.x = mouse.y = -9999; pointer.x = pointer.y = -9999; };
  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);

  // Lo pedido por el scroll (target) y lo que se muestra (cur), que lo sigue suave.
  const target = { f: 0, intro: 0, goal: -1 };
  const cur = { f: 0, intro: 0 };
  let pair = 0; // qué par de fotos está cargado en colA / colB
  const setPair = (k: number) => {
    if (k === pair) return;
    pair = k;
    geometry.attributes.colA.data = photos[k];
    geometry.attributes.colA.needsUpdate = true;
    geometry.attributes.colB.data = photos[Math.min(k + 1, photos.length - 1)];
    geometry.attributes.colB.needsUpdate = true;
  };
  pair = -1;
  setPair(0);

  let raf = 0;
  let last = performance.now();
  let time = 0;
  let settle = 0;
  let visible = false;
  // 30 cuadros por segundo cuando la foto ya está armada y nada cambia; 60 mientras se arma, cambia de rubro o sigue
  // al mouse. En celular y en modo liviano, siempre 30 (bitácora 46).
  const tranquilo = 1000 / 30 - 2;
  let quieta = false;
  const frame = (t: number) => {
    raf = 0;
    if (!visible || document.hidden) return;
    raf = requestAnimationFrame(frame);
    const minFrame = o.small || quieta || document.documentElement.classList.contains('modo-liviano') ? tranquilo : 0;
    if (minFrame && t - last < minFrame) return;
    const dt = Math.min(64, t - last);
    last = t;
    time += dt * 0.001;
    const k = Math.min(1, dt * 0.006);
    cur.f += (target.f - cur.f) * k;
    cur.intro += (target.intro - cur.intro) * k;
    const maxPair = Math.max(0, photos.length - 2);
    const p = Math.min(maxPair, Math.floor(cur.f));
    setPair(p);
    program.uniforms.uMix.value = Math.min(1, Math.max(0, cur.f - p));
    program.uniforms.uIntro.value = cur.intro;
    program.uniforms.uTime.value = time;
    // Una sola animación: la foto real nace mientras los puntos llegan a su lugar (y se deshace en puntos cuando se
    // van). Depende de cuánto falta para llegar a una foto y de cuánto se formó la nube al entrar.
    const ease = (t: number) => t * t * (3 - 2 * t);
    const near = 1 - Math.min(1, Math.abs(cur.f - (target.goal < 0 ? Math.round(cur.f) : target.goal)) / 0.5);
    const formed = Math.min(1, Math.max(0, (cur.intro - 0.55) / 0.45));
    const want = o.sharp ? ease(near) * ease(formed) : 0;
    // Con velocidad tope: nace en ~1 s (pareja, sin golpe) y se deshace más rápido (~0,4 s) al empezar otro cambio.
    settle += Math.max(-dt / 400, Math.min(dt / 1000, want - settle));
    const shown = ease(settle);
    program.uniforms.uSettle.value = shown;
    const mx = mouse.x - pointer.x, my = mouse.y - pointer.y;
    pointer.x += mx * 0.2;
    pointer.y += my * 0.2;
    quieta = Math.abs(target.f - cur.f) < 0.001 && Math.abs(target.intro - cur.intro) < 0.001 && Math.abs(want - settle) < 0.001
      && Math.abs(mx) + Math.abs(my) < 0.5;
    program.uniforms.uMouse.value = [pointer.x, pointer.y];
    renderer.render({ scene: mesh });
    o.onFrame?.(cur.f, cur.intro, shown);
    // Estado actual (lo leen las pruebas a mano en modo local; no va al sitio publicado).
    if (import.meta.env.DEV) (window as unknown as { __photoDots?: object }).__photoDots = { f: cur.f, intro: cur.intro, pair };
  };
  const start = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); });
  io.observe(o.canvasHost);
  const onVis = () => start();
  document.addEventListener('visibilitychange', onVis);

  let lost = false;
  const onLost = (e: Event) => { e.preventDefault(); lost = true; o.canvasHost.dataset.gl = 'lost'; cancelAnimationFrame(raf); raf = 0; visible = false; o.onLost?.(); };
  gl.canvas.addEventListener('webglcontextlost', onLost);
  o.canvasHost.dataset.gl = 'ok';

  return {
    masks: photos.map((p) => makeMask(p, cols, rows)),
    set(f, intro, goal = -1) {
      if (lost) return;
      target.f = f;
      target.intro = intro;
      target.goal = goal;
      start();
    },
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
      gl.canvas.removeEventListener('webglcontextlost', onLost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      gl.canvas.remove();
    },
  };
}
