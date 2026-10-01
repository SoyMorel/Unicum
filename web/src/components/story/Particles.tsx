// Fondo de partículas 3D (basado en <Particles /> de React Bits, con ogl).
// Agregados para UNICUM: reacciona a cada paso de la historia (evento "story:step"), sigue al mouse,
// se pausa cuando no se ve, queda quieto con "reducir movimiento", y en algunos pasos una parte
// de las partículas viaja a dibujar una figura en contorno (como una constelación).
import { useEffect, useRef } from 'react';
import { Camera, Geometry, Mesh, Program, Renderer } from 'ogl';
import { sampleFilled, samplePoints, TEE, type Shape } from './shapes';

type Props = {
  colors: string[];
  count?: number;
  mobileCount?: number;
};

// Cómo se ve cada paso: de más abiertas y tranquilas (título) a juntas en el centro ("Y listo"),
// y en el armador se vuelven a abrir y se calman para no distraer.
const SPREAD = [13, 10, 8, 4.5, 12];
const SPEED = [0.08, 0.16, 0.24, 0.12, 0.06];

// Figura que dibujan las partículas en cada paso (prototipo: solo el paso 2, la remera).
// side: de qué lado de la pantalla (en compu) queda la figura; en celular va arriba al centro.
// fill: la figura va rellena (si no, solo el contorno).
const FIGURES: Record<number, { shape: Shape; name: string; side: 'left' | 'right'; fill?: boolean }> = {
  2: { shape: TEE, name: 'tee', side: 'left', fill: true },
};
// Parte de las partículas que dibuja la figura; el resto sigue flotando alrededor (unas 225 en compu, 125 en celular).
const SHAPE_SHARE = 0.75;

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
  attribute float inShape;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform float uSpread;
  uniform float uBaseSize;
  uniform float uSizeRandomness;
  uniform float uMorph;
  uniform vec3 uRot;
  varying vec4 vRandom;
  varying vec3 vColor;
  varying float vMorph;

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
    vec3 shaped = target + wobble * 0.025 + vec3(0.0, sin(t * 0.9 + target.x * 2.0) * 0.012, 0.0);
    vMorph = m;
    vec4 mvPos = viewMatrix * modelMatrix * vec4(mix(free, shaped, m), 1.0);
    float size = (uBaseSize * (1.0 + uSizeRandomness * (random.x - 0.5))) / length(mvPos.xyz);
    // En la figura, puntos un poco más chicos y parejos: el contorno se lee más nítido.
    gl_PointSize = mix(size, uBaseSize * 0.62 / length(mvPos.xyz), m);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform float uTime;
  varying vec4 vRandom;
  varying vec3 vColor;
  varying float vMorph;
  void main() {
    vec2 uv = gl_PointCoord.xy;
    float d = length(uv - vec2(0.5));
    // Punto con un halo suave alrededor (se ve más "luz" que círculo plano).
    float core = smoothstep(0.5, 0.3, d);
    float glow = smoothstep(0.5, 0.0, d) * 0.35;
    vec3 col = vColor * 1.15 + 0.2 * sin(uv.yxx + uTime + vRandom.y * 6.28);
    // La figura brilla un poco más y tira a blanco lila, para destacarse del cielo.
    col = mix(col, vec3(0.93, 0.88, 1.0), vMorph * 0.45);
    gl_FragColor = vec4(col, max(core, glow) * mix(1.0, 1.15, vMorph));
  }
`;

export default function Particles({ colors, count = 900, mobileCount = 500 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    // Arranca enseguida. En la primera visita el loader de UNICUM tapa la página hasta que el fondo está listo
    // (evento "particles:ready"); en las siguientes, las partículas aparecen con un fundido.
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const raf0 = requestAnimationFrame(() => { if (!cancelled) cleanup = init(container); });
    return () => { cancelled = true; cancelAnimationFrame(raf0); cleanup?.(); };
  }, [colors, count, mobileCount]);

  function init(container: HTMLDivElement): (() => void) | undefined {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.matchMedia('(max-width: 900px)').matches;
    // En celular, resolución 1x (4 veces menos píxeles): son puntos de luz difusos, no se nota.
    const dpr = small ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    // En celular se anima a 30 fps (partículas lentas: no se percibe y ahorra la mitad del trabajo).
    const minFrame = small ? 1000 / 30 - 2 : 0;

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

    const camera = new Camera(gl, { fov: 15 });
    camera.position.set(0, 0, 20);

    const n = small ? mobileCount : count;
    const shapeCount = Math.round(n * SHAPE_SHARE);
    const positions = new Float32Array(n * 3);
    const randoms = new Float32Array(n * 4);
    const cols = new Float32Array(n * 3);
    const targets = new Float32Array(n * 3);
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
      inShape: { size: 1, data: inShape },
    });

    // Ubica la figura en la pantalla: del lado libre en compu, arriba al centro en celular.
    // A la distancia de la cámara, la mitad de la altura visible mide 20 · tan(7,5°) ≈ 2,63 unidades.
    let figureName = '';
    const placeFigure = (figure: (typeof FIGURES)[number] | undefined) => {
      figureName = figure?.name ?? '';
      if (!figure) return;
      const halfH = 20 * Math.tan((7.5 * Math.PI) / 180);
      const halfW = halfH * (gl.canvas.width / gl.canvas.height);
      const mobile = window.matchMedia('(max-width: 900px)').matches;
      const height = mobile ? halfH * 0.95 : halfH * 1.3;
      const cx = mobile ? 0 : (figure.side === 'left' ? -1 : 1) * halfW * 0.4;
      const cy = mobile ? halfH * 0.42 : -halfH * 0.02;
      const { width: w, height: h } = figure.shape;
      const scale = height / h;
      const pts = figure.fill ? sampleFilled(figure.shape, shapeCount) : samplePoints(figure.shape, shapeCount);
      for (let i = 0; i < shapeCount; i++) {
        const [px, py] = pts[i];
        targets.set([cx + (px - w / 2) * scale, cy - (py - h / 2) * scale, 0], i * 3);
      }
      geometry.attributes.target.data = targets;
      geometry.attributes.target.needsUpdate = true;
    };

    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uTime: { value: 0 },
        uSpread: { value: SPREAD[0] },
        uBaseSize: { value: (small ? 120 : 150) * dpr },
        uSizeRandomness: { value: 1 },
        uMorph: { value: 0 },
        uRot: { value: [0, 0, 0] },
      },
      transparent: true,
      depthTest: false,
    });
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
      if (FIGURES[s]) placeFigure(FIGURES[s]);
      container.dataset.shape = FIGURES[s]?.name ?? '';
    };
    applyStep(step);
    const onStep = (e: Event) => applyStep((e as CustomEvent<{ index: number }>).detail.index);
    window.addEventListener('story:step', onStep);

    const resize = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
      camera.perspective({ aspect: gl.canvas.width / gl.canvas.height });
      if (figureName) placeFigure(FIGURES[step]);
    };
    window.addEventListener('resize', resize);
    resize();

    // Sigue al mouse (el fondo está detrás del texto, así que se escucha en toda la ventana).
    const mouse = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    const onMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('mousemove', onMove);

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let rotZ = 0;
    let visible = true;
    let ready = false;
    const frame = (t: number) => {
      raf = 0;
      if (minFrame && t - last < minFrame && !reduce) {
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
      (window as unknown as { __particlesMorph?: number }).__particlesMorph = morph;
      elapsed += delta * speed;
      rotZ += 0.01 * speed;
      program.uniforms.uTime.value = elapsed * 0.001;
      program.uniforms.uSpread.value = spread;
      program.uniforms.uMorph.value = morph;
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
      if (visible && !document.hidden && (!reduce || morph !== target.morph)) raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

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

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('story:step', onStep);
      window.removeEventListener('story:step', onStepStatic);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
      if (container.contains(gl.canvas)) container.removeChild(gl.canvas);
    };
  }

  return <div ref={ref} className="particles" aria-hidden="true"></div>;
}
