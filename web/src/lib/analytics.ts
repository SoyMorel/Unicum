// Eventos para Google Analytics. Si Analytics no está cargado (sin código en site.json, o bloqueado), no hace nada.
type Gtag = (command: 'event', name: string, params?: Record<string, unknown>) => void;

export function track(name: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.('event', name, params);
}
