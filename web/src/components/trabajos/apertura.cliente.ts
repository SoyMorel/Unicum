// Lo que antes corría apenas se cargaba la página (bitácora 51: ahora corre después del primer dibujo).
import { gsap, initSmoothScroll, prefersReducedMotion } from '../../lib/motion/setup';

export function iniciar() {
  // Las fotos dejan de flotar cuando la apertura no está en pantalla (bitácora 46: no gastar en lo que no se ve).
  const apertura = document.querySelector<HTMLElement>('[data-apertura]');
  if (apertura) new IntersectionObserver(([e]) => apertura.classList.toggle('is-fuera', !e.isIntersecting)).observe(apertura);

  // Las fotos arrancan desordenadas por los bordes y se ordenan en la grilla al bajar.
  if (!prefersReducedMotion()) {
    initSmoothScroll();
    const scatter = [[.1, .2], [.88, .18], [.07, .72], [.9, .76], [.26, .9], [.72, .9], [.3, .1], [.7, .1]];
    const cards = gsap.utils.toArray<HTMLElement>('[data-ap-card]');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '[data-apertura]', start: 'top top', end: '+=140%', pin: true, scrub: 0.8, invalidateOnRefresh: true },
    });
    // Bitácora 30, más lenta y más mágica: el título se disuelve, las fotos llegan en ola (de a una, con pausas que se
    // acortan), por caminos curvos (x e y con curvas distintas), con un pequeño rebote y un destello al llegar, y al
    // final "NUESTROS TRABAJOS" se enfoca.
    const delays = [0.02, 0.08, 0.13, 0.17, 0.2, 0.22, 0.235, 0.24];
    const travel = 0.66;
    tl.to('[data-ap-copy]', { opacity: 0, y: -50, scale: 0.94, filter: 'blur(6px)', ease: 'power1.in', duration: 0.4 }, 0.04);
    cards.forEach((card, i) => {
      const [sx, sy] = scatter[i % scatter.length];
      const at = delays[i % delays.length];
      const from = (axis: 'x' | 'y') => () => {
        const r = card.getBoundingClientRect();
        return axis === 'x'
          ? sx * innerWidth - (r.left + r.width / 2 - (gsap.getProperty(card, 'x') as number))
          : sy * innerHeight - (r.top + r.height / 2 - (gsap.getProperty(card, 'y') as number));
      };
      tl.from(card, { x: from('x'), ease: 'power1.inOut', duration: travel }, at)
        .from(card, { y: from('y'), ease: 'power2.inOut', duration: travel }, at)
        .from(card, { rotation: (i % 2 ? 1 : -1) * (14 + (i * 5) % 9), scale: 0.6 + ((i * 7) % 5) / 10, ease: 'back.out(1.6)', duration: travel }, at);
      const glow = card.querySelector('[data-ap-glow]');
      if (glow) {
        tl.fromTo(glow, { opacity: 0, scale: 0.4 }, { opacity: 0.72, scale: 1.1, ease: 'power2.out', duration: 0.07, immediateRender: false }, at + travel - 0.06)
          .to(glow, { opacity: 0, scale: 1.6, ease: 'power1.out', duration: 0.14 }, at + travel + 0.01);
      }
    });
    tl.fromTo('[data-ap-after]',
      { opacity: 0, scale: 0.92, filter: 'blur(8px)' },
      { opacity: 1, scale: 1, filter: 'blur(0px)', ease: 'power2.out', duration: 0.2, immediateRender: false },
      0.8);

    // El gesto que la recorre (2,2 s, esparcidas ↔ juntas) lo maneja la página: src/lib/motion/sectionSteps.ts.
  }
}
