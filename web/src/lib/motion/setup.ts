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
