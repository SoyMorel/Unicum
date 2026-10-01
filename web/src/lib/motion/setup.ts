import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Scroll suave con inercia, sincronizado con ScrollTrigger. Una sola vez por página.
export function initSmoothScroll(): Lenis | null {
  if (lenis || prefersReducedMotion()) return lenis;
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  // El carrito bloquea el scroll con html.cart-open; Lenis mueve la página por código, así que se frena aparte.
  const html = document.documentElement;
  new MutationObserver(() => {
    if (html.classList.contains('cart-open')) lenis?.stop();
    else lenis?.start();
  }).observe(html, { attributes: true, attributeFilter: ['class'] });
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
  pending.splice(0).forEach((fn) => fn());
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

export function startOnEngage(fn: () => void) {
  if (engaged) { fn(); ScrollTrigger.refresh(); return; }
  pending.push(fn);
  if (armed) return;
  armed = true;
  // Si la página ya abrió más abajo (por ejemplo al volver atrás), se arma enseguida.
  if (window.scrollY > 0) { queueMicrotask(engage); return; }
  ENGAGE_EVENTS.forEach((e) => window.addEventListener(e, engage, { capture: true, passive: true, once: true }));
}
