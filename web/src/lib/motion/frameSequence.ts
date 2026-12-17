// Secuencia de cuadros en un <canvas> que avanza con el scroll (técnica Apple). Hoy no la usa ninguna página: queda
// guardada, con los cuadros de public/media/seq/proceso/, por si vuelve "El proceso" (bitácora 22).
// Estructura de archivos: public/media/seq/{nombre}/{mobile|desktop}/0000.avif … + manifest.json { count, width, height }.

export type SequenceSet = 'mobile' | 'desktop';

// Avance del scroll (0 a 1) → número de cuadro (0 … count-1). Valores raros o fuera de rango quedan en los bordes.
export function frameForProgress(progress: number, count: number): number {
  if (!Number.isFinite(progress) || count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(progress * (count - 1))));
}

// El cuadro ya cargado más cercano al pedido (en un empate, el anterior). null si no hay ninguno.
export function nearestLoaded(target: number, loaded: ReadonlySet<number>): number | null {
  if (loaded.has(target)) return target;
  let best: number | null = null;
  for (const i of loaded) {
    const d = Math.abs(i - target);
    const bd = best === null ? Infinity : Math.abs(best - target);
    if (d < bd || (d === bd && best !== null && i < best)) best = i;
  }
  return best;
}

// Orden de descarga: primero, último y después mitades sucesivas. Así cualquier posición del scroll tiene pronto
// un cuadro cercano, aunque la red sea lenta.
export function loadOrder(count: number): number[] {
  if (count <= 0) return [];
  const order: number[] = [0];
  const seen = new Set(order);
  const add = (i: number) => { if (!seen.has(i)) { seen.add(i); order.push(i); } };
  add(count - 1);
  let step = count - 1;
  while (step > 1) {
    const half = step / 2;
    for (let start = 0; start + half < count - 1 + 1e-9; start += step) add(Math.round(start + half));
    step = half;
  }
  for (let i = 0; i < count; i++) add(i);
  return order;
}

// Rectángulo para dibujar una imagen "cover": cubre todo el destino sin deformarse, centrada.
export function coverRect(srcW: number, srcH: number, dstW: number, dstH: number) {
  const scale = Math.max(dstW / srcW, dstH / srcH);
  const w = srcW * scale;
  const h = srcH * scale;
  return { x: (dstW - w) / 2, y: (dstH - h) / 2, w, h };
}

export const pickSet = (viewportWidth: number): SequenceSet => (viewportWidth < 768 ? 'mobile' : 'desktop');

export type FrameSequence = { setProgress(p: number): void; load(): void; destroy(): void };

// first: la imagen HTML del primer cuadro (ya cargada con prioridad, es el LCP). Se dibuja mientras no haya otra.
export function createFrameSequence(
  canvas: HTMLCanvasElement,
  opts: { count: number; url: (i: number) => string; first: HTMLImageElement },
): FrameSequence {
  const ctx = canvas.getContext('2d', { alpha: false });
  const frames: (HTMLImageElement | undefined)[] = new Array(opts.count);
  const loaded = new Set<number>();
  let current = 0;
  let started = false;
  let destroyed = false;

  function draw() {
    if (!ctx || destroyed) return;
    const i = nearestLoaded(current, loaded);
    const img = i === null ? opts.first : frames[i];
    if (!img || !img.naturalWidth) return;
    const r = coverRect(img.naturalWidth, img.naturalHeight, canvas.width, canvas.height);
    ctx.drawImage(img, r.x, r.y, r.w, r.h);
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    draw();
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  return {
    setProgress(p) {
      const next = frameForProgress(p, opts.count);
      if (next === current) return;
      current = next;
      requestAnimationFrame(draw);
    },
    load() {
      if (started) return;
      started = true;
      // De a pocos a la vez, en el orden de loadOrder, para no saturar la red del celular.
      const queue = loadOrder(opts.count);
      const next = () => {
        const i = queue.shift();
        if (i === undefined || destroyed) return;
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => { frames[i] = img; loaded.add(i); if (Math.abs(i - current) <= 2) draw(); next(); };
        img.onerror = next;
        img.src = opts.url(i);
      };
      for (let k = 0; k < 4; k++) next();
    },
    destroy() {
      destroyed = true;
      ro.disconnect();
    },
  };
}
