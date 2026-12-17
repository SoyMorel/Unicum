// Lo que antes corría apenas se cargaba la página (bitácora 51: ahora corre después del primer dibujo).
import { gsap, prefersReducedMotion, startOnEngage } from '../../lib/motion/setup';

export function iniciar() {

  // Columnas a distinta velocidad (solo en compu: en celular la tercera columna se acomoda abajo y queda quieta).
  if (!prefersReducedMotion()) {
    startOnEngage(() => {
      // Cada columna sube a su velocidad (en % de su alto) mientras cruza la pantalla.
      const mover = (selector: string, speeds: number[]) => () => {
        gsap.utils.toArray<HTMLElement>(selector).forEach((col, i) => {
          gsap.fromTo(col, { yPercent: 0 }, {
            yPercent: speeds[i], ease: 'none',
            scrollTrigger: { trigger: col, start: 'top bottom', end: 'bottom top', scrub: true },
          });
        });
      };
      const mm = gsap.matchMedia();
      mm.add('(min-width: 901px)', mover('[data-col]', [-12, 10, -22]));
      mm.add('(max-width: 900px)', mover('[data-col="0"], [data-col="1"]', [-8, 8]));
    });
  }
}
