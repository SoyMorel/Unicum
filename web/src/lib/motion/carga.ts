// Pantalla de carga y "modo liviano" (bitácora 46). Archivo chico a propósito: lo usa toda página y no trae GSAP.
//
// trasLaCarga: lo pesado de la página (partículas, cielo) espera a que se vaya la pantalla de carga. Debajo de ella
// no se ve nada y, si arrancaba igual, la animación del logo se trababa en compus comunes.
//
// Modo liviano: si la compu no llega a una fluidez mínima, la página se aliviana sola (sin cielo de partículas en
// Trabajos, partículas a 30 cuadros por segundo, pantalla de carga sin manchas). Se recuerda en la visita.

const cargaActiva = () => {
  const pl = document.getElementById('preloader');
  return !!pl && !document.documentElement.classList.contains('seen') && !pl.classList.contains('is-hidden')
    && getComputedStyle(pl).display !== 'none';
};

export function trasLaCarga(fn: () => void) {
  if (cargaActiva()) window.addEventListener('preloader:fin', () => fn(), { once: true });
  else fn();
}

export const esLiviano = () => document.documentElement.classList.contains('modo-liviano');

const CLAVE = 'unicum:liviano';

export function activarLiviano() {
  if (esLiviano()) return;
  document.documentElement.classList.add('modo-liviano');
  try { sessionStorage.setItem(CLAVE, 'si'); } catch { /* modo privado */ }
  window.dispatchEvent(new Event('modo-liviano'));
}

// ¿El navegador dibuja el 3D sin placa de video? Pasa con la "aceleración por hardware" apagada (por ejemplo en
// Opera GX) o sin placa: las partículas las calcula el procesador y todo se traba. Se pregunta una vez y en segundo
// plano (placa.worker.ts; bitácora 62): antes se creaba un lienzo 3D en la página y eso la trababa hasta 0,7 s.
// Si el navegador no puede preguntar en segundo plano, se asume que hay placa: igual queda la medición de cuadros.
let placa: Promise<boolean> | undefined;
export function sinPlacaDeVideo(): Promise<boolean> {
  return (placa ??= preguntarPlaca());
}
function preguntarPlaca(): Promise<boolean> {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return Promise.resolve(false);
  return new Promise((listo) => {
    let w: Worker | undefined;
    const fin = (sinPlaca: boolean) => { listo(sinPlaca); w?.terminate(); };
    try {
      w = new Worker(new URL('./placa.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return fin(false);
    }
    w.onmessage = (e) => fin(e.data === true);
    w.onerror = () => fin(false);
    setTimeout(() => fin(false), 4000);
  });
}

// Sin placa de video: modo liviano directo. Si no, mide unos 45 cuadros con la página quieta (después de la pantalla
// de carga): si el cuadro del medio tarda más de 30 ms (menos de ~33 por segundo), pasa a modo liviano.
// Celular (bitácora 64): con la página quieta, un celular lento igual dibuja cuadros rápido, así que medir cuadros no
// alcanza. Se cronometra una cuenta corta y fija (tres veces, se toma la más rápida): si tarda más de 28 ms (unas 8
// veces más que una compu común; un celular de gama media tarda 8 a 18 ms), es un celular débil y va liviano.
// Ahí no se pregunta por la placa de video (todos los celulares tienen).
const CUENTA_LENTA = 28;
function cuenta(): number {
  const t = performance.now();
  let x = 0;
  for (let i = 0; i < 100_000; i++) x += Math.sqrt(i) * Math.sin(i);
  (globalThis as { __cuenta?: number }).__cuenta = x; // que el navegador no se saltee la cuenta
  return performance.now() - t;
}
function medirCelular() {
  const tiempos: number[] = [];
  const otra = () => {
    tiempos.push(cuenta());
    if (tiempos.length < 3) { setTimeout(otra, 150); return; }
    if (Math.min(...tiempos) > CUENTA_LENTA) activarLiviano();
    else try { sessionStorage.setItem(CLAVE, 'no'); } catch { /* */ }
  };
  otra();
}

export function vigilarFluidez() {
  let guardado: string | null = null;
  try { guardado = sessionStorage.getItem(CLAVE); } catch { /* */ }
  if (guardado || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (matchMedia('(max-width: 900px)').matches) { trasLaCarga(() => setTimeout(medirCelular, 1200)); return; }
  const medir = () => {
    if (esLiviano()) return;
    if (document.hidden) { document.addEventListener('visibilitychange', medir, { once: true }); return; }
    const cuadros: number[] = [];
    let antes = performance.now();
    const tick = (t: number) => {
      cuadros.push(t - antes);
      antes = t;
      if (cuadros.length < 45) { requestAnimationFrame(tick); return; }
      cuadros.sort((a, b) => a - b);
      if (cuadros[cuadros.length >> 1] > 30) activarLiviano();
      else try { sessionStorage.setItem(CLAVE, 'no'); } catch { /* */ }
    };
    requestAnimationFrame(tick);
  };
  sinPlacaDeVideo().then((sinPlaca) => {
    if (sinPlaca) activarLiviano();
    else trasLaCarga(() => setTimeout(medir, 1200));
  });
}

// Bitácora 51: primero se pinta la página y después se arman las animaciones. Antes, el motor de animaciones (GSAP y
// el scroll suave) se ejecutaba antes del primer dibujo: Lighthouse en celular contaba ese trabajo y el título de
// Trabajos "tardaba" 3,3 s. Cada parte se anota en la cola y corre, en el orden en que se anotó (el de la página),
// apenas pasó el primer dibujo. La pantalla de carga tapa ese instante, así que no se nota.
let pintada: Promise<void> | null = null;
// Se espera al primer dibujo de verdad (el aviso "first-contentful-paint" del navegador): un solo cuadro de
// animación no alcanza, a veces llega antes de que la página se dibuje y el trabajo vuelve a quedar adelante.
// Si el aviso no llega (pestaña en segundo plano, navegador viejo), se sigue igual a los 2,5 s.
const trasElPrimerDibujo = () => (pintada ??= new Promise<void>((listo) => {
  let hecho = false;
  const seguir = () => { if (hecho) return; hecho = true; requestAnimationFrame(() => setTimeout(listo, 0)); };
  setTimeout(seguir, 2500);
  if (performance.getEntriesByName('first-contentful-paint').length) return seguir();
  try {
    const po = new PerformanceObserver((lista) => {
      if (lista.getEntriesByName('first-contentful-paint').length) { po.disconnect(); seguir(); }
    });
    po.observe({ type: 'paint', buffered: true });
  } catch { seguir(); }
}));
let cadena: Promise<unknown> = Promise.resolve();

// El primer movimiento de la persona (scroll, toque, tecla o mouse) se anota desde que abre la página: las partes que
// "se arman al moverse" ahora se registran después del primer dibujo, y si la persona se movió antes no se pierde.
let movido = false;
export const MOVIMIENTOS = ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown', 'pointermove'] as const;
const anotar = () => {
  movido = true;
  MOVIMIENTOS.forEach((e) => window.removeEventListener(e, anotar, { capture: true }));
};
MOVIMIENTOS.forEach((e) => window.addEventListener(e, anotar, { capture: true, passive: true }));
export const yaSeMovio = () => movido;

export function trasPintar(fn: () => unknown) {
  cadena = cadena.then(trasElPrimerDibujo).then(fn).catch((e) => { console.error(e); });
}
