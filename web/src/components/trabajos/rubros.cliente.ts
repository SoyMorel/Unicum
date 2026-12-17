// Lo que antes corría apenas se cargaba la página (bitácora 51: ahora corre después del primer dibujo).
import { gsap, ScrollTrigger, initSmoothScroll, prefersReducedMotion, startOnEngage } from '../../lib/motion/setup';
import type { PhotoParticles } from '../../lib/motion/photoParticles';

export function iniciar() {
  const sec = document.querySelector<HTMLElement>('[data-rubros]');

  // "is-dots" lo puso el script en línea de arriba (movimiento + 3D disponibles).
  if (sec?.classList.contains('is-dots') && !prefersReducedMotion() && Number(sec.dataset.count) > 1) {
    const lenis = initSmoothScroll();
    const items = [...sec.querySelectorAll<HTMLElement>('[data-rubro]')];
    const steps = [...sec.querySelectorAll<HTMLElement>('[data-rubro-step]')];
    // Fotos reales por número de rubro (los rubros sin foto no tienen: quedan huecos en la lista).
    const reals: HTMLElement[] = [];
    sec.querySelectorAll<HTMLElement>('[data-dots-real]').forEach((el) => { reals[Number(el.dataset.dotsReal)] = el; });
    const nombres = items.map((el) => el.querySelector('h3')?.textContent ?? '');
    const frameEl = sec.querySelector<HTMLElement>('[data-dots-frame]')!;
    const swipe = sec.classList.contains('is-swipe');
    // Táctil: lo que aparece nítido al terminar de formarse cada rubro (su foto real, o su nombre si no tiene foto).
    const nitidas = items.map((_, i) => reals[i] ?? sec.querySelector<HTMLElement>(`[data-dots-word="${i}"]`));
    const n = items.length;
    let active = 0;
    let dots: PhotoParticles | null = null;
    const state = { f: 0, intro: 0 };

    // Foto real: con los puntos ya armados, la lupa la muestra; entera recién al final de la formación.
    const onFrame = (f: number, intro: number, settle: number) => {
      if (swipe) {
        const v = settle > 0.9 ? '1' : '0';
        if (frameEl.dataset.nitida !== v) frameEl.dataset.nitida = v;
        nitidas.forEach((el, i) => {
          if (!el) return;
          const v = settle * Math.max(0, 1 - Math.abs(f - i) * 4);
          const o = v.toFixed(3);
          if (el.style.opacity === o) return;
          el.style.opacity = o;
          // Nace desenfocada y se va enfocando, como si los puntos se fundieran en la foto.
          el.style.filter = v > 0.995 || v < 0.005 ? '' : `blur(${((1 - v) * 5).toFixed(1)}px)`;
        });
        return;
      }
      const shown = Math.pow(Math.max(0, (intro - 0.85) / 0.15), 2);
      const formed = Math.min(1, Math.max(0, (intro - 0.5) / 0.3));
      frameEl.style.setProperty('--rv', shown.toFixed(3));
      reals.forEach((el, i) => {
        const o = (formed * Math.max(0, 1 - Math.abs(f - i) * 4)).toFixed(3);
        if (el.style.opacity !== o) el.style.opacity = o;
      });
    };
    const paint = () => dots?.set(state.f, state.intro, active);
    // Sin 3D (no se pudo armar, no cargó o el navegador lo perdió): vuelve la lista común, sin fijar la sección.
    const fallback = () => {
      st?.kill(true); st = null;
      dots?.destroy(); dots = null;
      sec.classList.remove('is-dots');
      ScrollTrigger.refresh();
    };

    // Lo pesado (3D + fotos chicas) se arma recién cuando la persona empieza a moverse: la carga queda liviana.
    // Si se llegó con un link directo a esta sección (/#que-hacemos), se arma ya: la persona vino a verla.
    const start = (fn: () => void) => (location.hash === '#' + sec.id ? fn() : startOnEngage(fn));
    start(() => {
      import('../../lib/motion/photoParticles').then(async ({ createPhotoParticles, wordImage }) => {
        const palette: string[] = JSON.parse(sec.dataset.colors!);
        const fotos: (string | null)[] = JSON.parse(sec.dataset.dots!);
        // Sin foto: una imagen con el nombre del rubro, dibujada acá mismo (no se baja nada).
        const sources = await Promise.all(fotos.map((s, i) => s ?? wordImage(nombres[i], palette)));
        return createPhotoParticles({
          onFrame,
          canvasHost: sec.querySelector('[data-dots-canvas]')!,
          frame: frameEl,
          sources,
          palette,
          small: matchMedia('(max-width: 900px)').matches,
          sharp: swipe,
          onLost: () => fallback(),
        });
      }).then((d) => {
        // Nombre nítido: el mismo tamaño y degradé que la imagen de la que leen los puntos (ver wordImage).
        if (d && swipe) {
          const palette: string[] = JSON.parse(sec.dataset.colors!);
          const w = frameEl.clientWidth, h = frameEl.clientHeight;
          const probe = document.createElement('canvas').getContext('2d')!;
          const family = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
          probe.font = `100px ${family}`;
          sec.querySelectorAll<HTMLElement>('[data-dots-word]').forEach((el) => {
            const words = (el.textContent ?? '').toLocaleUpperCase('es-AR').split(/\s+/).filter(Boolean);
            const widest = Math.max(...words.map((x) => probe.measureText(x).width), 1);
            el.style.fontSize = `${Math.min(100 * (w * 0.86) / widest, (h * 0.8) / (words.length * 0.92))}px`;
            el.style.backgroundImage = `linear-gradient(to bottom right, ${(palette.length > 1 ? palette : ['#fff', '#fff']).join(', ')})`;
          });
        }
        return d;
      }).then((d) => {
        // Sin 3D de verdad (placa de video apagada, etc.): vuelve la lista común.
        if (!d) return fallback();
        dots = d;
        paint();
        reals.forEach((el) => { if (el.dataset.src) el.setAttribute('src', el.dataset.src); });
        // Máscara de la foto real: forma de la nube ∩ (círculo de la lupa ∪ foto entera cuando ya se reveló).
        // Máscara: con lupa (compu), nube ∩ (lupa ∪ foto revelada); táctil, solo la forma de la nube.
        d?.masks.forEach((m, i) => {
          const el = reals[i];
          if (!el) return;
          const v = swipe
            ? `url(${m})`
            : `url(${m}), radial-gradient(circle 150px at var(--mx, -999px) var(--my, -999px), #000 45%, transparent 90%), `
              + 'linear-gradient(rgba(0,0,0,var(--rv, 0)), rgba(0,0,0,var(--rv, 0)))';
          el.style.maskImage = v;
          el.style.setProperty('-webkit-mask-image', v);
        });
      }).catch(fallback); // si la conexión falla al bajar el 3D: la lista común, no una sección vacía
    });

    // La lupa sigue al mouse solo dentro de la sección (antes escuchaba toda la página, aunque no se viera).
    // Solo con mouse: en el celular el dedo abría agujeros en la foto mientras se deslizaba.
    sec.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = frameEl.getBoundingClientRect();
      // La primera vez que el mouse llega a la foto, el aviso deja de repetir la rasqueta.
      if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) sec.classList.add('has-lupa');
      frameEl.style.setProperty('--mx', `${e.clientX - r.left}px`);
      frameEl.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
    sec.addEventListener('pointerleave', () => { frameEl.style.removeProperty('--mx'); frameEl.style.removeProperty('--my'); });

    const hint = sec.querySelector<HTMLElement>('.rb__hint');
    const hintNext = hint?.querySelector<HTMLElement>('[data-hint-next]');
    const setActive = (now: number) => {
      if (now === active) return;
      items[active].classList.remove('is-on'); steps[active].classList.remove('is-on');
      items[now].classList.add('is-on'); steps[now].classList.add('is-on');
      steps[active].querySelector('button')?.removeAttribute('aria-current');
      steps[now].querySelector('button')?.setAttribute('aria-current', 'true');
      active = now;
      // El aviso del mouse se apaga en los rubros sin foto.
      frameEl.dataset.foto = reals[now] ? '1' : '0';
      // Táctil: el aviso pasa la rasqueta de nuevo con el nombre del rubro que sigue.
      if (swipe && hint && hintNext) {
        const last = now >= items.length - 1;
        sec.classList.toggle('is-last', last);
        if (!last) {
          hintNext.textContent = steps[now + 1].textContent;
          hint.classList.remove('is-printing');
          void hint.offsetWidth; // vuelve a arrancar la pasada
          hint.classList.add('is-printing');
        }
      }
    };
    const stepsEl = sec.querySelector<HTMLElement>('.rb__steps')!;
    const morphTo = (i: number) => {
      setActive(i);
      // Táctil: el nombre del rubro activo queda centrado en su renglón (solo se mueve ese renglón, no la página).
      if (stepsEl.scrollWidth > stepsEl.clientWidth) {
        const r = steps[i].getBoundingClientRect();
        const box = stepsEl.getBoundingClientRect();
        stepsEl.scrollTo({ left: stepsEl.scrollLeft + r.left - box.left - (box.width - r.width) / 2, behavior: 'smooth' });
      }
      gsap.to(state, { f: i, duration: swipe ? 1.5 : 1.1, ease: 'power2.inOut', overwrite: 'auto', onUpdate: paint });
    };

    // La nube se junta y forma la primera foto apenas la sección asoma (no hace falta seguir bajando).
    ScrollTrigger.create({
      trigger: sec, start: 'top 65%',
      onEnter: () => gsap.to(state, { intro: 1, duration: 1.4, ease: 'power2.out', onUpdate: paint }),
      onLeaveBack: () => gsap.to(state, { intro: 0, duration: 0.8, ease: 'power2.in', onUpdate: paint }),
    });

    // Un scroll = un rubro: al empujar la rueda (o el dedo) un poco, la página viaja sola al rubro siguiente con la
    // rueda frenada (así no se saltea ninguno); después, un ratito de calma para que la inercia no dispare otro salto.
    const STEP = 0.75; // pantallas de scroll por rubro
    let travelling = false;
    let restAt = 0;
    let idle = 0;
    let trip = 0;
    let st: ScrollTrigger | null = null;
    let focused: number | null = null; // rubro con el foco del teclado
    function goTo(i: number) {
      if (!lenis || !st) return;
      const id = ++trip;
      const land = () => { if (id === trip) { travelling = false; restAt = performance.now() + 350; } };
      travelling = true;
      if (i !== active) morphTo(i);
      // 1 px adentro de los bordes: justo en el borde la sección cuenta como "afuera" y volvería a disparar la entrada.
      const y = Math.min(st.end - 1, Math.max(st.start + 1, st.start + (st.end - st.start) * (i / (n - 1))));
      lenis.scrollTo(y, { duration: 0.9, lock: true, force: true, easing: (t: number) => 1 - Math.pow(1 - t, 3), onComplete: land });
      // Si el dedo cancela el viaje en el celular (sin aviso de llegada), se libera igual.
      window.setTimeout(land, 1100);
    }
    if (swipe) {
      // Táctil: el rubro que se ve es el que quedó centrado en la tira; tocar un nombre de la lista lleva a ese rubro.
      const list = sec.querySelector<HTMLElement>('.rb__list')!;
      // El rubro que se ve es el que tiene el borde izquierdo más cerca del de la tira (se mide cada uno, así nada se
      // desfasa aunque cambien los márgenes).
      const visible = () => {
        const left = list.getBoundingClientRect().left;
        let best = 0, dist = Infinity;
        items.forEach((el, i) => { const d = Math.abs(el.getBoundingClientRect().left - left); if (d < dist) { dist = d; best = i; } });
        return best;
      };
      const show = (i: number) => {
        const el = items[Math.max(0, Math.min(n - 1, i))];
        list.scrollTo({ left: list.scrollLeft + el.getBoundingClientRect().left - list.getBoundingClientRect().left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      };
      let raf = 0;
      list.addEventListener('scroll', () => {
        sec.classList.add('has-swiped');
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { const i = visible(); if (i !== active) morphTo(i); });
      }, { passive: true });
      steps.forEach((el, i) => el.addEventListener('click', () => show(i)));
      // Deslizar sobre la foto: hacia la izquierda el siguiente, hacia la derecha el anterior.
      let start: { id: number; x: number; y: number } | null = null;
      frameEl.addEventListener('pointerdown', (e) => { start = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
      frameEl.addEventListener('pointercancel', () => { start = null; });
      frameEl.addEventListener('pointerup', (e) => {
        if (!start || start.id !== e.pointerId) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        start = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) show(active + (dx < 0 ? 1 : -1));
      });
    } else {
      // Teclas Fin/Inicio: Chrome lleva la página de a poco, así que pasa por los rubros; durante ese viaje la sección
      // no frena nada (si no, atrapaba la página y la devolvía al primer rubro).
      let passUntil = 0;
      addEventListener('keydown', (e) => { if (e.key === 'End' || e.key === 'Home') passUntil = performance.now() + 1500; });
      const passing = () => performance.now() < passUntil;
      st = ScrollTrigger.create({
        trigger: sec, start: 'top top', end: () => '+=' + innerHeight * STEP * (n - 1), pin: true, invalidateOnRefresh: true,
        // Al entrar (bajando o volviendo desde abajo) se frena la inercia en el primer o el último rubro.
        // Si se llegó con el teclado, al rubro que tiene el foco (si no, la entrada lo devolvía al primero).
        // Si la página pasó de largo de un salto (tecla Fin o Inicio, un link a otra sección), no se la frena.
        // Si la página ya va camino a un rubro (por ejemplo, tocaron su botón), no se la desvía al primero.
        onEnter: (self) => { if (self.progress < 1 && !passing() && !travelling) goTo(focused ?? 0); },
        onEnterBack: (self) => { if (self.progress > 0 && !passing() && !travelling) goTo(focused ?? n - 1); },
        onUpdate: (self) => {
          // El "volver al rubro" pendiente se cancela con cualquier movimiento (también al salir de la sección: si no,
          // cortaba el gesto que lleva a la galería).
          clearTimeout(idle);
          if (travelling || !lenis || !self.isActive || passing()) return;
          const d = self.progress * (n - 1) - active;
          if (Math.abs(d) > 0.06 && performance.now() > restAt) {
            const to = Math.max(0, Math.min(n - 1, active + Math.sign(d)));
            if (to !== active) return goTo(to);
          }
          // Si la persona se quedó a mitad de camino, vuelve suave al rubro que está mostrando.
          if (self.progress > 0 && self.progress < 1) idle = window.setTimeout(() => { if (st?.isActive) goTo(active); }, 160);
        },
      });
      // Cada nombre de la lista es un botón: la página viaja a ese rubro (bitácora 38).
      steps.forEach((el, i) => el.addEventListener('click', () => goTo(i)));
      // Con el teclado: al llegar con Tab al botón de un rubro, la página viaja a ese rubro y lo muestra.
      items.forEach((el, i) => {
        el.addEventListener('focusin', () => { focused = i; if (i !== active) goTo(i); });
        el.addEventListener('focusout', () => { focused = null; });
      });
      // Si la página abrió más abajo (por ejemplo al volver atrás), el rubro que corresponde a esa posición.
      if (st.progress > 0 && st.progress < 1) { const i = Math.round(st.progress * (n - 1)); state.f = i; state.intro = 1; setActive(i); }
    }
  }
}
