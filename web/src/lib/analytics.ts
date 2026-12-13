// Eventos para Google Analytics. Si Analytics no está cargado (sin código en site.json, o bloqueado), no hace nada.
type Gtag = (command: 'event', name: string, params?: Record<string, unknown>) => void;

export function track(name: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.('event', name, params);
}

// Clics a WhatsApp (el objetivo de todo el sitio): página, texto del botón y sección donde está, para saber desde
// dónde escribe la gente. Nunca se manda el link ni el mensaje (puede llevar lo que la persona escribió).
// "beacon": el aviso sale aunque el navegador cambie de pestaña o de app enseguida.
export const pagePath = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, '') : path);

export function trackWhatsapp(params: { boton: string; seccion: string } & Record<string, string>): void {
  track('whatsapp_click', { pagina: pagePath(location.pathname), ...params, transport_type: 'beacon' });
}

// El bloque donde está el botón: su id, el título que lo nombra o su marca data-*. Distingue botones con el mismo texto.
// Un link puede decir su sección a mano con data-wa-seccion (por ejemplo, el botón flotante, que está en todas).
function seccionDe(a: Element): string {
  const propia = a.getAttribute('data-wa-seccion');
  if (propia) return propia;
  const s = a.closest('section, article, header, footer, nav, aside');
  if (!s) return 'pagina';
  const data = [...s.attributes].find((x) => x.name.startsWith('data-') && !x.name.startsWith('data-astro'));
  return s.id || s.getAttribute('aria-labelledby') || data?.name.slice(5) || s.tagName.toLowerCase();
}

// Un solo escucha para todo el sitio: cualquier link a WhatsApp (de hoy o de mañana) se cuenta solo.
export function trackWhatsappLinks(): void {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="https://wa.me/"]');
    if (!a) return;
    const texto = (a.textContent ?? '').replace(/\s+/g, ' ').trim() || a.getAttribute('aria-label') || '';
    trackWhatsapp({ boton: texto.slice(0, 80), seccion: seccionDe(a) });
  });
}
