// Lo que antes corría apenas se cargaba la página (bitácora 51: ahora corre después del primer dibujo).
import { initSmoothScroll, prefersReducedMotion, ScrollTrigger } from '../motion/setup';
import { sectionSteps } from '../motion/sectionSteps';
import { trasPintar } from '../motion/carga';

export function iniciar() {
  // Un gesto = una sección (bitácora 33): apertura (esparcidas ↔ juntas, a su ritmo) → rubros → galería (lo único con
  // scroll libre) → cierre → final de la página. Los rubros fijos de la compu manejan su recorrido (un gesto por rubro);
  // en celular se pasan de costado y la sección entera es un paso.
  const smooth = prefersReducedMotion() ? null : initSmoothScroll();
  if (smooth) {
    const q = (s: string) => () => document.querySelector(s);
    const rubros = document.querySelector<HTMLElement>('[data-rubros]');
    sectionSteps(smooth, [
      { el: q('[data-apertura]'), inside: () => 'step', duration: 2.2,
        // Pareja (casi lineal, apenas suave en las puntas): las curvas las pone cada foto, así el viaje no se amontona.
        ease: (t) => 0.85 * t + 0.15 * (-(Math.cos(Math.PI * t) - 1) / 2) },
      // Si las partículas no arrancan (sin 3D), los rubros quedan como lista larga: scroll libre.
      {
        el: q('[data-rubros]'),
        inside: () => {
          if (rubros?.parentElement?.classList.contains('pin-spacer')) return 'own';
          return rubros?.classList.contains('is-dots') && rubros.classList.contains('is-swipe') ? 'step' : 'free';
        },
      },
      { el: q('[data-galeria]'), endEl: q('.trabajos__more'), inside: () => 'free' },
      { el: q('[data-cierre]'), endEl: q('footer'), inside: () => 'step' },
    ]);
  }
  // Llegar con un link a una sección (por ejemplo "Mirá lo que estampamos" del footer → /#que-hacemos): al cargar, la
  // Apertura se fija y agrega alto, y el navegador queda en el lugar viejo. Cuando todo se acomoda, se va a la sección.
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* link roto: se queda arriba */ }
  const target = id ? document.getElementById(id) : null;
  if (target) {
    const go = () => target.scrollIntoView({ block: 'start' });
    ScrollTrigger.addEventListener('refresh', go);
    // Solo al llegar: después, la persona manda (si gira el celular no se la devuelve a la sección).
    window.setTimeout(() => ScrollTrigger.removeEventListener('refresh', go), 3000);
  }
  // Las animaciones ahora se arman con la página ya cargada (bitácora 51), así que nadie avisa "ya cargó": al final de
  // la cola, cuando todas las partes están armadas, se recalculan juntas (y el link a una sección llega a su lugar).
  trasPintar(() => {
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    // Todo Trabajos armado (lo leen las pruebas antes de simular gestos).
    performance.mark('unicum:trabajos-listo');
  });
}
