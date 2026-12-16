// Pantalla de carga y "modo liviano" (bitácora 46). Archivo chico a propósito: lo usa toda página y no trae GSAP.
//
// trasLaCarga: lo pesado de la página (partículas, cielo) espera a que se vaya la pantalla de carga. Debajo de ella
// no se ve nada y, si arrancaba igual, la animación del logo se trababa en compus comunes.
//
// Modo liviano: si la compu no llega a una fluidez mínima, la página se aliviana sola (sin cielo de partículas en
// Trabajos, partículas a 30 cuadros por segundo, pantalla de carga sin manchas). Se recuerda en la visita.

export const cargaActiva = () => {
  const pl = document.getElementById('preloader');
  return !!pl && !document.documentElement.classList.contains('seen') && !pl.classList.contains('is-hidden')
    && getComputedStyle(pl).display !== 'none';
};

export function trasLaCarga(fn: () => void) {
  if (cargaActiva()) window.addEventListener('preloader:fin', () => fn(), { once: true });
  else fn();
}

export const esLiviano = () => document.documentElement.classList.contains('modo-liviano');

const CLAVE = 'unicum:liviano';

export function activarLiviano() {
  if (esLiviano()) return;
  document.documentElement.classList.add('modo-liviano');
  try { sessionStorage.setItem(CLAVE, 'si'); } catch { /* modo privado */ }
  window.dispatchEvent(new Event('modo-liviano'));
}

// ¿El navegador dibuja el 3D sin placa de video? Pasa con la "aceleración por hardware" apagada (por ejemplo en
// Opera GX) o sin placa: las partículas las calcula el procesador y todo se traba. Se pregunta una vez, con un lienzo
// chico que se libera enseguida.
let sinPlaca: boolean | undefined;
export function sinPlacaDeVideo(): boolean {
  if (sinPlaca === undefined) sinPlaca = preguntarPlaca();
  return sinPlaca;
}
function preguntarPlaca(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const nombre = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i.test(nombre);
  } catch {
    return true;
  }
}

// Sin placa de video: modo liviano directo. Si no, mide unos 45 cuadros con la página quieta (después de la pantalla
// de carga): si el cuadro del medio tarda más de 30 ms (menos de ~33 por segundo), pasa a modo liviano.
// En celular no hace falta: ya va liviano de por sí.
export function vigilarFluidez() {
  let guardado: string | null = null;
  try { guardado = sessionStorage.getItem(CLAVE); } catch { /* */ }
  if (guardado || matchMedia('(max-width: 900px)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (sinPlacaDeVideo()) { activarLiviano(); return; }
  const medir = () => {
    if (document.hidden) { document.addEventListener('visibilitychange', medir, { once: true }); return; }
    const cuadros: number[] = [];
    let antes = performance.now();
    const tick = (t: number) => {
      cuadros.push(t - antes);
      antes = t;
      if (cuadros.length < 45) { requestAnimationFrame(tick); return; }
      cuadros.sort((a, b) => a - b);
      if (cuadros[cuadros.length >> 1] > 30) activarLiviano();
      else try { sessionStorage.setItem(CLAVE, 'no'); } catch { /* */ }
    };
    requestAnimationFrame(tick);
  };
  trasLaCarga(() => setTimeout(medir, 1200));
}
