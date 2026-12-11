// Link de WhatsApp con el mensaje ya escrito. El texto se codifica entero (ñ, tildes, &, #, ? viajan bien).
export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
