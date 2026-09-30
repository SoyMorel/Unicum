import { buildMessage } from './buildMessage';
import type { OrderChannel } from './types';

export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function createWhatsAppChannel(
  phone: string,
  greeting: string,
  open: (url: string) => void = (url) => { window.open(url, '_blank', 'noopener'); },
  // La dirección real del sitio donde está el cliente: así los links a las fotos funcionan al publicar.
  baseUrl: () => string = () => window.location.origin,
): OrderChannel {
  return {
    // Abrir sin await previo: si no, el navegador bloquea la ventana nueva.
    // Un canal futuro que guarde primero en la base debería navegar con location.href.
    async send(order) {
      open(whatsappUrl(phone, buildMessage(order, { greeting, baseUrl: baseUrl() })));
    },
  };
}
