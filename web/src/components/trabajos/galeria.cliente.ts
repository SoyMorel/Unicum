// Lo que antes corría apenas se cargaba la página (bitácora 51: ahora corre después del primer dibujo).
import { gsap, prefersReducedMotion, startOnEngage } from '../../lib/motion/setup';

export function iniciar() {

  // Columnas a distinta velocidad (solo en compu: en celular la tercera columna se acomoda abajo y queda quieta).
  if (!prefersReducedMotion()) {
    startOnEngage(() => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 901px)', () => {
        const speeds = [-12, 10, -22];
        gsap.utils.toArray<HTMLElement>('[data-col]').forEach((col, i) => {
          gsap.fromTo(col, { yPercent: 0 }, { yPercent: speeds[i], ease: 'none', scrollTrigger: { trigger: col, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
      });
      mm.add('(max-width: 900px)', () => {
        const speeds = [-8, 8];
        gsap.utils.toArray<HTMLElement>('[data-col="0"], [data-col="1"]').forEach((col, i) => {
          gsap.fromTo(col, { yPercent: 0 }, { yPercent: speeds[i], ease: 'none', scrollTrigger: { trigger: col, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
      });
    });
  }
}
