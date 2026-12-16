// Lo que antes corría apenas se cargaba la página (bitácora 51: ahora corre después del primer dibujo).
import { startOnEngage } from '../../lib/motion/setup';
import { esLiviano } from '../../lib/motion/carga';

export function iniciar() {

  const host = document.querySelector<HTMLElement>('[data-cielo]');
  if (host) {
    let desarmar: (() => void) | null = null;
    startOnEngage(() => {
      if (esLiviano()) return;
      // Sin React: el mismo cielo de Personalizá, armado directo (particlesSky.ts).
      import('../story/particlesSky').then(({ mountParticles }) => {
        if (esLiviano()) return;
        const box = document.createElement('div');
        box.className = 'particles';
        host.appendChild(box);
        const quitar = mountParticles(box, JSON.parse(host.dataset.colors!));
        desarmar = () => { quitar(); box.remove(); };
      });
    });
    window.addEventListener('modo-liviano', () => { desarmar?.(); desarmar = null; });
  }
}
