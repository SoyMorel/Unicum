// Fondo de partículas 3D (basado en <Particles /> de React Bits, con ogl).
// Agregados para UNICUM: reacciona a cada paso de la historia (evento "story:step"), sigue al mouse,
// se pausa cuando no se ve, queda quieto con "reducir movimiento", y en algunos pasos una parte
// de las partículas viaja a dibujar una figura en contorno (como una constelación) y pasa de una figura a la otra.
// Este módulo no depende de React: lo usan el componente <Particles /> de Personalizá y el cielo de Trabajos.
import { Camera, Geometry, Mesh, Program, Renderer } from 'ogl';
import { GIFT, IDEA, samplePoints, TEE, TEE_IDEA, type Shape } from './shapes';

// Cantidad de partículas (en celular, menos: la pantalla es chica y el teléfono trabaja menos).
const COUNT = { desktop: 1150, mobile: 820 };
// Parte de las partículas que dibuja la figura; el resto sigue flotando alrededor (unas 230 en compu y 250 en celular,
// donde hacen falta casi las mismas para que el cielo no quede vacío).
const SHAPE_SHARE = { desktop: 0.8, mobile: 0.7 };

// Cómo se ve el cielo en cada paso (portada, pasos 1 a 4 y armador): qué tan abierto y qué tan rápido gira.
// En el armador se abre y se calma para no distraer.
const SPREAD = [13, 10, 8, 7, 7, 12];
const SPEED = [0.08, 0.16, 0.24, 0.12, 0.14, 0.06];

// Figura que dibujan las partículas en cada paso (en la portada y el armador, ninguna: cielo libre).
// En compu: side, de qué lado queda (el libre de texto); dx, qué tan lejos del centro; dy, un poco más arriba (+)
// o más abajo (−); maxW, ancho máximo (para figuras apaisadas). En celular van arriba al centro y el texto abajo.
type Figure = { shape: Shape; name: string; side: 'left' | 'right'; dx?: number; dy?: number; maxW?: number };
const FIGURES: Record<number, Figure> = {
  // Más chica y más a la derecha y abajo: con el título en dos renglones, la lamparita tapaba el texto.
  1: { shape: IDEA, name: 'idea', side: 'right', dx: 0.47, dy: -0.3, maxW: 0.6 },
  2: { shape: TEE, name: 'tee', side: 'left' },
  3: { shape: TEE_IDEA, name: 'tee-idea', side: 'right', dx: 0.47, dy: 0.04 },
  4: { shape: GIFT, name: 'regalo', side: 'right' },
};

const hexToRgb = (hex: string): [number, number, number] => {
  let h = hex.replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const vertex = /* glsl */ `
  attribute vec3 position;
  attribute vec4 random;
  attribute vec3 color;
  attribute vec3 target;
  attribute vec3 prevTarget;
  attribute float inShape;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uSpread;
  uniform float uBaseSize;
  uniform float uMorph;
  uniform float uBlend;
  uniform vec3 uRot;
  varying vec4 vRandom;
  varying vec3 vColor;
  varying float vMorph;
  varying float vText;
  varying float vFade;

  mat3 rotation(vec3 a) {
    float cx = cos(a.x), sx = sin(a.x), cy = cos(a.y), sy = sin(a.y), cz = cos(a.z), sz = sin(a.z);
    mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
    mat3 ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
    mat3 rz = mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0);
    return rz * ry * rx;
  }

  void main() {
    vRandom = random;
    vColor = color;
    float t = uTime;
    // Partícula libre: dentro de la esfera, girando y ondulando.
    vec3 pos = position * uSpread;
    pos.z *= 10.0;
    vec3 wobble = vec3(
      sin(t * random.z + 6.28 * random.w) * mix(0.1, 1.5, random.x),
      sin(t * random.y + 6.28 * random.x) * mix(0.1, 1.5, random.w),
      sin(t * random.w + 6.28 * random.y) * mix(0.1, 1.5, random.z)
    );
    vec3 free = rotation(uRot) * pos + wobble;
    // Partícula de la figura: llega en olas (cada una con su demora) y queda casi quieta, respirando apenas.
    float m = inShape * smoothstep(0.0, 1.0, clamp(uMorph * 1.7 - random.w * 0.7, 0.0, 1.0));
    // Al pasar de una figura a otra, cada partícula viaja de su lugar en la anterior al de la nueva (también en olas).
    float b = smoothstep(0.0, 1.0, clamp(uBlend * 1.6 - random.z * 0.6, 0.0, 1.0));
    vec3 goal = mix(prevTarget, target, b);
    // Las letras casi no se mueven (si no, el temblor borra los trazos); el contorno respira un poco más.
    float isText = smoothstep(0.1, 0.2, goal.z);
    vec3 shaped = goal + wobble * mix(0.008, 0.003, isText) + vec3(0.0, sin(t * 0.9 + goal.x * 2.0) * 0.006, 0.0);
    vMorph = m;
    // Las partículas de las figuras, mientras flotan sueltas, son casi invisibles: así el cielo queda delicado
    // y no tapa los textos; se "encienden" a medida que viajan a formar la figura.
    vFade = mix(1.0, mix(0.1, 1.0, m), inShape);
    vec4 mvPos = viewMatrix * modelMatrix * vec4(mix(free, shaped, m), 1.0);
    vText = isText;
    // Cada estrella libre con su tamaño, con tope: una que pasa muy cerca de la cámara no se vuelve una mancha
    // enorme sobre el texto. En la figura, puntos parejos (y más finos en las letras): el trazo se lee nítido.
    float size = min(uBaseSize * (0.5 + random.x) / length(mvPos.xyz), uBaseSize * 0.12);
    gl_PointSize = mix(size * mix(1.0, 0.6, inShape), uBaseSize * mix(0.95, 0.68, isText) / length(mvPos.xyz), m);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  varying vec4 vRandom;
  varying vec3 vColor;
  varying float vMorph;
  varying float vText;
  varying float vFade;
  void main() {
    vec2 uv = gl_PointCoord.xy;
    float d = length(uv - vec2(0.5));
    // Punto con un halo suave alrededor (se ve más "luz" que círculo plano).
    float core = smoothstep(0.5, 0.3, d);
    float glow = smoothstep(0.5, 0.0, d) * 0.35;
    vec3 col = vColor * 1.15 + 0.2 * sin(uv.yxx + uTime + vRandom.y * 6.28);
    // La figura brilla un poco más y tira a blanco lila, para destacarse del cielo.
    col = mix(col, vec3(0.97, 0.93, 1.0), vMorph * 0.65);
    // Y titila apenas, cada punto a su ritmo: parece una constelación viva.
    float twinkle = mix(1.0, 0.85 + 0.15 * sin(uTime * 22.0 + vRandom.x * 40.0), vMorph);
    gl_FragColor = vec4(col, max(core, glow) * mix(1.0, 1.6, vMorph) * mix(twinkle, 1.3, vText) * vFade);
  }
`;

// Arma el cielo dentro de container y devuelve cómo desarmarlo. Arranca en el próximo cuadro.
// Si el navegador pierde el 3D (pasa cuando se recarga muchas veces o la placa de video se reinicia),
// al devolverlo se arma todo de nuevo.
export function mountParticles(container: HTMLElement, colors: string[]): () => void {
  let cleanup: ((free?: boolean) => void) | undefined;
  let cancelled = false;
  const start = () => { if (!cancelled) cleanup = init(container, colors, restart); };
  const restart = () => { cleanup?.(false); cleanup = undefined; start(); };
  const raf0 = requestAnimationFrame(start);
  return () => { cancelled = true; cancelAnimationFrame(raf0); cleanup?.(); };
}

// free: al irse de la página se libera el contexto 3D enseguida (si no, Chrome los acumula y, pasado un
// límite, apaga el 3D de la pestaña y el fondo desaparece).
function init(container: HTMLElement, colors: string[], onRestored: () => void): ((free?: boolean) => void) | undefined {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = window.matchMedia('(max-width: 900px)').matches;
  // Resolución 1x también en compu (bitácora 46; antes hasta 2x): son puntos de luz difusos, no se nota y en pantallas
  // de alta resolución es 4 veces menos trabajo para la placa de video.
  // En modo liviano (compu lenta o sin placa de video), a 0,6x: un tercio de los píxeles, y siguen siendo luces suaves.
  const dpr = document.documentElement.classList.contains('modo-liviano') ? 0.6 : 1;
  // 30 cuadros por segundo cuando el cielo está tranquilo (partículas lentas: no se percibe y ahorra la mitad del
  // trabajo); 60 solo mientras arma o desarma una figura. En celular y en modo liviano, siempre 30.
  const tranquilo = 1000 / 30 - 2;

  let renderer: Renderer;
  try {
    renderer = new Renderer({ dpr, depth: false, alpha: true });
  } catch {
    // Sin WebGL: queda el fondo degradé de la página (y se avisa igual, para que el loader no espere).
    (window as unknown as { __particlesReady?: boolean }).__particlesReady = true;
    window.dispatchEvent(new Event('particles:ready'));
    return;
  }
  const gl = renderer.gl;
  container.appendChild(gl.canvas);
  gl.clearColor(0, 0, 0, 0);
  container.dataset.gl = 'ok';
  let lost = false;
  const onLost = (e: Event) => {
    e.preventDefault(); // avisa al navegador que queremos el 3D de vuelta
    lost = true;
    container.dataset.gl = 'lost';
    cancelAnimationFrame(raf);
    raf = 0;
  };
  gl.canvas.addEventListener('webglcontextlost', onLost);
  gl.canvas.addEventListener('webglcontextrestored', onRestored);

  const camera = new Camera(gl, { fov: 15 });
  camera.position.set(0, 0, 20);

  const n = small ? COUNT.mobile : COUNT.desktop;
  const shapeCount = Math.round(n * (small ? SHAPE_SHARE.mobile : SHAPE_SHARE.desktop));
  const positions = new Float32Array(n * 3);
  const randoms = new Float32Array(n * 4);
  const cols = new Float32Array(n * 3);
  const targets = new Float32Array(n * 3);
  const prevTargets = new Float32Array(n * 3);
  const inShape = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0, len = 0;
    do {
      x = Math.random() * 2 - 1;
      y = Math.random() * 2 - 1;
      z = Math.random() * 2 - 1;
      len = x * x + y * y + z * z;
    } while (len > 1 || len === 0);
    const r = Math.cbrt(Math.random());
    positions.set([x * r, y * r, z * r], i * 3);
    randoms.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    cols.set(hexToRgb(colors[Math.floor(Math.random() * colors.length)] ?? '#ffffff'), i * 3);
    inShape[i] = i < shapeCount ? 1 : 0;
  }

  const geometry = new Geometry(gl, {
    position: { size: 3, data: positions },
    random: { size: 4, data: randoms },
    color: { size: 3, data: cols },
    target: { size: 3, data: targets },
    prevTarget: { size: 3, data: prevTargets },
    inShape: { size: 1, data: inShape },
  });

  // Ubica la figura en la pantalla: del lado libre en compu, arriba al centro en celular.
  // A la distancia de la cámara, la mitad de la altura visible mide 20 · tan(7,5°) ≈ 2,63 unidades.
  // travel: si las partículas ya forman otra figura, viajan desde ahí (si no, la nueva aparece en su lugar).
  let figureName = '';
  let blend = 1;
  // Celular: lugar libre (en unidades de la escena) entre el borde de abajo del menú y lo primero que se ve del texto
  // del paso actual. El texto se mide dentro de su paso (no depende del scroll); cuando el paso está en pantalla, su
  // borde de arriba coincide con el de la pantalla, igual que el del fondo de partículas.
  const zonaCelular = () => {
    const halfH = 20 * Math.tan((7.5 * Math.PI) / 180);
    const altoPx = container.clientHeight || window.innerHeight;
    const porPx = (2 * halfH) / altoPx;
    const menu = document.querySelector('.nav')?.getBoundingClientRect().bottom ?? 60;
    const paso = document.querySelectorAll<HTMLElement>('[data-story] [data-chapter]')[step];
    let texto = altoPx * 0.55;
    if (paso) {
      const visible = [...paso.children].find((el) => getComputedStyle(el).display !== 'none');
      if (visible) texto = visible.getBoundingClientRect().top - paso.getBoundingClientRect().top;
    }
    const arriba = menu + 16;
    const abajo = Math.max(arriba + 120, texto - 20);
    return { alto: (abajo - arriba) * porPx, centro: halfH - ((arriba + abajo) / 2) * porPx };
  };
  const placeFigure = (figure: Figure | undefined, travel: boolean) => {
    figureName = figure?.name ?? '';
    if (!figure) return;
    const halfH = 20 * Math.tan((7.5 * Math.PI) / 180);
    const halfW = halfH * (gl.canvas.width / gl.canvas.height);
    const mobile = window.matchMedia('(max-width: 900px)').matches;
    // Lo más grande que entra en su zona: alto y ancho máximos.
    // Celular (bitácora 69): la zona es el lugar libre real entre el menú de arriba y el texto del paso.
    const zona = mobile ? zonaCelular() : null;
    const maxH = zona ? zona.alto : halfH * 1.3;
    // Celular: hasta el 70 % del ancho y apenas corrida a la izquierda, para no tocar los puntitos de pasos.
    const maxW = mobile ? halfW * 1.4 : halfW * (figure.maxW ?? 0.78);
    const cx = mobile ? -halfW * 0.06 : (figure.side === 'left' ? -1 : 1) * halfW * (figure.dx ?? 0.4);
    const cy = zona ? zona.centro : halfH * (figure.dy ?? -0.02);
    const { width: w, height: h } = figure.shape;
    const scale = Math.min(maxH / h, maxW / w);
    // Dónde está cada partícula ahora (a mitad de camino si venía viajando) → punto de partida del viaje.
    for (let i = 0; i < shapeCount; i++) {
      const k = travel ? Math.min(1, Math.max(0, blend * 1.6 - randoms[i * 4 + 2] * 0.6)) : 1;
      const e = k * k * (3 - 2 * k);
      for (let c = 0; c < 3; c++) prevTargets[i * 3 + c] += (targets[i * 3 + c] - prevTargets[i * 3 + c]) * e;
    }
    const pts = samplePoints(figure.shape, shapeCount);
    for (let i = 0; i < shapeCount; i++) {
      const [px, py, isText] = pts[i];
      // Los puntos de las letras quedan apenas más cerca (z): el shader lo usa para dibujarlos más finos.
      targets.set([cx + (px - w / 2) * scale, cy - (py - h / 2) * scale, isText * 0.25], i * 3);
    }
    if (!travel) prevTargets.set(targets);
    blend = travel ? 0 : 1;
    geometry.attributes.target.data = targets;
    geometry.attributes.target.needsUpdate = true;
    geometry.attributes.prevTarget.data = prevTargets;
    geometry.attributes.prevTarget.needsUpdate = true;
  };

  const program = new Program(gl, {
    vertex,
    fragment,
    uniforms: {
      uTime: { value: 0 },
      uSpread: { value: SPREAD[0] },
      uBaseSize: { value: (small ? 120 : 150) * dpr },
      uMorph: { value: 0 },
      uBlend: { value: 1 },
      uRot: { value: [0, 0, 0] },
    },
    transparent: true,
    depthTest: false,
  });
  // Mezcla "aditiva": donde los puntos se juntan, la luz se suma (como estrellas de verdad). No cuesta rendimiento.
  program.setBlendFunc(gl.SRC_ALPHA, gl.ONE);
  const mesh = new Mesh(gl, { mode: gl.POINTS, geometry, program });

  // Paso actual de la historia → valores objetivo (se acercan de a poco, suave).
  const stepOf = () => Number((document.querySelector('[data-story]') as HTMLElement | null)?.dataset.step ?? 0);
  let step = stepOf();
  const targetFor = (s: number) => {
    const i = Math.max(0, Math.min(SPREAD.length - 1, s));
    return { spread: SPREAD[i], speed: SPEED[i], morph: FIGURES[s] ? 1 : 0 };
  };
  let target = targetFor(step);
  let spread = target.spread;
  let speed = target.speed;
  let morph = 0;
  const applyStep = (s: number) => {
    step = s;
    target = targetFor(s);
    // Nueva figura: se ubica ya (las partículas viajan desde donde estén). Si no hay, la anterior se desarma.
    if (FIGURES[s]) placeFigure(FIGURES[s], morph > 0.05 && !reduce);
    container.dataset.shape = FIGURES[s]?.name ?? '';
  };
  applyStep(step);
  const onStep = (e: Event) => applyStep((e as CustomEvent<{ index: number }>).detail.index);
  window.addEventListener('story:step', onStep);

  const resize = () => {
    renderer.setSize(container.clientWidth, container.clientHeight);
    camera.perspective({ aspect: gl.canvas.width / gl.canvas.height });
    if (figureName) placeFigure(FIGURES[step], false);
  };
  window.addEventListener('resize', resize);
  resize();

  // Sigue al mouse (el fondo está detrás del texto, así que se escucha en toda la ventana). Solo al mouse de verdad
  // (bitácora 69): en el celular cada toque también avisa "mouse" y la figura se corría lejos del dedo y se quedaba
  // ahí (tocar los puntitos de la derecha la tiraba contra el borde izquierdo).
  const mouse = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', onMove);

  let raf = 0;
  let last = performance.now();
  let elapsed = 0;
  let rotZ = 0;
  let visible = true;
  let ready = false;
  const frame = (t: number) => {
    raf = 0;
    if (lost) return;
    const ocupado = morph !== target.morph || blend < 1 || Math.abs(target.spread - spread) > 0.002 || Math.abs(target.speed - speed) > 0.002;
    const minFrame = small || !ocupado || document.documentElement.classList.contains('modo-liviano') ? tranquilo : 0;
    if (t - last < minFrame && !reduce) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const delta = Math.min(64, t - last);
    last = t;
    spread += (target.spread - spread) * 0.04;
    speed += (target.speed - speed) * 0.04;
    // La figura se arma y se desarma en ~1,5 s (con "reducir movimiento", directo).
    morph = reduce ? target.morph : morph + (target.morph - morph) * Math.min(1, delta * 0.0035);
    if (Math.abs(target.morph - morph) < 0.002) morph = target.morph;
    // Cuánto está armada la figura (0 a 1): lo leen las pruebas automáticas.
    (window as unknown as { __particlesMorph?: number }).__particlesMorph = morph;
    elapsed += delta * speed;
    rotZ += 0.01 * speed;
    program.uniforms.uTime.value = elapsed * 0.001;
    program.uniforms.uSpread.value = spread;
    program.uniforms.uMorph.value = morph;
    blend = reduce ? 1 : Math.min(1, blend + delta * 0.0011);
    program.uniforms.uBlend.value = blend;
    // La rotación solo afecta a las partículas libres: la figura se mantiene derecha.
    program.uniforms.uRot.value = [Math.sin(elapsed * 0.0002) * 0.1, Math.cos(elapsed * 0.0005) * 0.15, rotZ];
    pointer.x += (mouse.x - pointer.x) * 0.05;
    pointer.y += (mouse.y - pointer.y) * 0.05;
    mesh.position.x = -pointer.x * 0.8;
    mesh.position.y = -pointer.y * 0.8;
    renderer.render({ scene: mesh, camera });
    if (!ready) {
      ready = true;
      container.classList.add('is-ready');
      (window as unknown as { __particlesReady?: boolean }).__particlesReady = true;
      window.dispatchEvent(new Event('particles:ready'));
    }
    if (visible && !document.hidden && (!reduce || morph !== target.morph || blend < 1)) raf = requestAnimationFrame(frame);
  };
  const start = () => { if (!raf && !lost) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  // Pausa cuando la historia no está en pantalla o la pestaña está oculta.
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !reduce) start();
  });
  io.observe(container);
  const onVisibility = () => { if (!document.hidden && visible && !reduce) start(); };
  document.addEventListener('visibilitychange', onVisibility);
  // Con "reducir movimiento" se redibuja solo cuando cambia el paso (la figura aparece directo).
  const onStepStatic = () => { if (reduce) start(); };
  window.addEventListener('story:step', onStepStatic);

  start();

  return (free = true) => {
    cancelAnimationFrame(raf);
    gl.canvas.removeEventListener('webglcontextlost', onLost);
    gl.canvas.removeEventListener('webglcontextrestored', onRestored);
    if (free && !lost) gl.getExtension('WEBGL_lose_context')?.loseContext();
    io.disconnect();
    window.removeEventListener('resize', resize);
    window.removeEventListener('story:step', onStep);
    window.removeEventListener('story:step', onStepStatic);
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('visibilitychange', onVisibility);
    if (container.contains(gl.canvas)) container.removeChild(gl.canvas);
  };
}
