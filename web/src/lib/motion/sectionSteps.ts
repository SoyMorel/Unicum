// Un gesto = una sección (bitácora 33). La página se arma con partes en orden; cada parte tiene un comienzo y un final
// (si queda fija, el espacio que ocupa mientras está fija) y dice cómo se recorre por dentro:
//   - "step": un gesto lleva de una punta a la otra (y entre una parte y la siguiente, siempre un gesto).
//   - "free": scroll libre (la galería).
//   - "own":  la parte maneja su propio recorrido (los rubros fijos en compu: un gesto por rubro).
// Después de la última parte, el scroll es libre. Mismo mecanismo que los pasos de Personalizado: ruedita (un gesto
// nuevo tras ~180 ms quieto), teclado (flechas, Av Pág, espacio) y dedo (~30 px alcanzan).
import type Lenis from 'lenis';

export type Part = {
  el: () => Element | null;
  // Si el final lo marca otro elemento (la galería termina con su botón "Ver trabajos destacados").
  endEl?: () => Element | null;
  inside: () => 'step' | 'free' | 'own';
  // Tiempo del recorrido por dentro de esta parte (la apertura tiene su propio ritmo).
  duration?: number;
  ease?: (t: number) => number;
};

// Curva suave de ida y vuelta (arranca y frena despacio). La usan los gestos de Trabajos y los pasos de Personalizá.
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Lo que ocupa en la página: si la sección quedó fija, GSAP la envuelve en un .pin-spacer con el alto del tramo fijo.
function box(el: Element): [number, number] {
  const b = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el;
  const r = b.getBoundingClientRect();
  return [r.top + window.scrollY, r.bottom + window.scrollY];
}

type Seg = { from: number; to: number; kind: 'step' | 'free' | 'own'; duration: number; ease: (t: number) => number };

export function sectionSteps(smooth: Lenis, parts: Part[]) {
  // Tramos de punta a punta, en orden: el de adentro de cada parte y el que la une con la siguiente.
  const segments = (): Seg[] => {
    const vh = window.innerHeight;
    const segs: Seg[] = [];
    let prevEnd: number | null = null;
    for (const p of parts) {
      const el = p.el();
      if (!el) continue;
      const top = box(el)[0];
      const endEl = p.endEl?.() ?? el;
      const end = Math.max(top, box(endEl)[1] - vh);
      if (prevEnd !== null && top > prevEnd + 2) segs.push({ from: prevEnd, to: top, kind: 'step', duration: 1.2, ease: easeInOut });
      if (end > top + 2) segs.push({ from: top, to: end, kind: p.inside(), duration: p.duration ?? 1.2, ease: p.ease ?? easeInOut });
      prevEnd = end;
    }
    return segs;
  };

  // Adónde lleva un gesto desde donde está la página, o null si ahí manda el scroll normal.
  const target = (dir: 1 | -1): Seg & { dest: number } | null => {
    const y = window.scrollY;
    for (const s of segments()) {
      const hit = dir > 0 ? y >= s.from - 2 && y < s.to - 2 : y > s.from + 2 && y <= s.to + 2;
      if (hit) return s.kind === 'step' ? { ...s, dest: dir > 0 ? s.to : s.from } : null;
    }
    return null;
  };

  let busy = false;
  let lastWheel = 0;
  let trip = 0;
  const go = (s: Seg & { dest: number }) => {
    busy = true;
    const mine = ++trip;
    const done = () => { if (trip === mine) busy = false; };
    smooth.scrollTo(s.dest, { duration: s.duration, easing: s.ease, lock: true, force: true, onComplete: done });
    // Si otra animación reemplaza esta (por ejemplo, los rubros se acomodan solos o el foco cae en un botón), Lenis no
    // avisa que terminó: sin esto la página quedaba trabada para siempre.
    window.setTimeout(done, s.duration * 1000 + 150);
  };

  window.addEventListener('wheel', (e) => {
    const now = performance.now();
    const fresh = now - lastWheel > 180;
    lastWheel = now;
    if (Math.abs(e.deltaY) < 1) return;
    if (busy) { e.preventDefault(); e.stopPropagation(); return; }
    const t = target(e.deltaY > 0 ? 1 : -1);
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    if (fresh) go(t);
  }, { capture: true, passive: false });

  window.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).closest('input, textarea, select, button')) return;
    const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
    if (!dir) return;
    const t = target(dir);
    if (!t && !busy) return;
    e.preventDefault();
    e.stopPropagation();
    if (t && !busy) go(t);
  }, { capture: true });

  let touchX = 0;
  let touchY = 0;
  let touchDir: 0 | 1 | -1 = 0;
  let touchDone = false;
  let touchStepped = false;
  let touchFree = false;
  window.addEventListener('touchstart', (e) => {
    touchX = e.touches[0]?.clientX ?? 0;
    touchY = e.touches[0]?.clientY ?? 0;
    touchDir = 0;
    touchDone = false;
    touchStepped = false;
    // Con dos dedos (pellizcar para hacer zoom) el gesto es libre.
    touchFree = e.touches.length > 1;
  }, { capture: true, passive: true });
  window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) { touchFree = true; touchStepped = false; }
    if (touchFree) return;
    const dx = (e.touches[0]?.clientX ?? touchX) - touchX;
    const dy = touchY - (e.touches[0]?.clientY ?? touchY);
    if (!touchDir && Math.max(Math.abs(dx), Math.abs(dy)) > 6) {
      // De costado (por ejemplo, pasar los rubros): el gesto es libre hasta soltar.
      if (Math.abs(dx) >= Math.abs(dy)) { touchFree = true; return; }
      touchDir = dy > 0 ? 1 : -1;
      // La decisión se toma una vez por gesto: si arrancó en un tramo libre, el dedo mueve la página normal hasta soltar.
      touchStepped = busy || target(touchDir) !== null;
    }
    if (!touchDir || !touchStepped) return;
    e.preventDefault();
    if (!touchDone && !busy && Math.abs(dy) > 30) {
      const t = target(touchDir);
      touchDone = true;
      if (t) go(t);
    }
  }, { capture: true, passive: false });

  // Si el scroll queda a mitad de un tramo de un gesto (por ejemplo, con impulso desde la galería), va a la punta más
  // cercana. Un salto grande de una vez (un link, la tecla Fin) no se acomoda: la persona fue ahí a propósito.
  let idle = 0;
  let prevY = window.scrollY;
  let jumped = false;
  smooth.on('scroll', () => {
    const now = window.scrollY;
    jumped = Math.abs(now - prevY) > window.innerHeight * 0.5;
    prevY = now;
    if (busy) return;
    clearTimeout(idle);
    idle = window.setTimeout(() => {
      if (busy || jumped) return;
      const y = window.scrollY;
      const s = segments().find((x) => x.kind === 'step' && y > x.from + 2 && y < x.to - 2);
      if (s) go({ ...s, dest: y - s.from < s.to - y ? s.from : s.to });
    }, 160);
  });
}
