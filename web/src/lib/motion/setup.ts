import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { trasLaCarga, yaSeMovio } from './carga';

gsap.registerPlugin(ScrollTrigger);
// Marca cuándo se cargó el motor de animaciones (lo leen las pruebas de fluidez: tiene que ser después del primer
// dibujo de la página, bitácora 51).
performance.mark('unicum:animaciones');

let lenis: Lenis | null = null;

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Scroll suave con inercia, sincronizado con ScrollTrigger. Una sola vez por página.
export function initSmoothScroll(): Lenis | null {
  if (lenis || prefersReducedMotion()) return lenis;
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export { gsap, ScrollTrigger };

// Animaciones que no se ven al entrar (más abajo en la página): se arman recién cuando la persona empieza a
// moverse (scroll, toque, tecla o mouse). Así la carga queda liviana; el armado es en el mismo orden en que se
// pidieron, y al final se recalculan todas las posiciones juntas.
const pending: (() => void)[] = [];
let engaged = false;
let armed = false;
const ENGAGE_EVENTS = ['scroll', 'wheel', 'touchstart', 'keydown', 'pointerdown', 'pointermove'] as const;

function engage() {
  if (engaged) return;
  engaged = true;
  ENGAGE_EVENTS.forEach((e) => window.removeEventListener(e, engage, { capture: true }));
  // Con la pantalla de carga a la vista, se espera a que se vaya (bitácora 46): mover el mouse sobre ella armaba las
  // partículas debajo y la animación del logo se trababa.
  trasLaCarga(() => {
    pending.splice(0).forEach((fn) => fn());
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  });
}

export function startOnEngage(fn: () => void) {
  if (engaged && !pending.length) { fn(); ScrollTrigger.refresh(); return; }
  if (engaged) { pending.push(fn); return; }
  pending.push(fn);
  if (armed) return;
  armed = true;
  // Si la página ya abrió más abajo (por ejemplo al volver atrás) o la persona ya se movió, se arma enseguida.
  if (window.scrollY > 0 || yaSeMovio()) { queueMicrotask(engage); return; }
  ENGAGE_EVENTS.forEach((e) => window.addEventListener(e, engage, { capture: true, passive: true, once: true }));
}
