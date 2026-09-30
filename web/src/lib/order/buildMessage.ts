import { formatPrice } from '../pricing';
import { productPath } from '../product';
import type { Order } from './types';

const lower = (s: string) => s.toLocaleLowerCase('es-AR');
const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('es-AR') + s.slice(1);

type MessageOptions = {
  greeting?: string;
  // Dirección del sitio (ej. "https://unicum.com.ar"): con ella cada ítem lleva el link a su foto.
  baseUrl?: string;
};

export function buildMessage(order: Order, { greeting = 'Hola Unicum!', baseUrl }: MessageOptions = {}): string {
  if (order.kind === 'custom') {
    const lines = [
      `${greeting} Quiero mi diseño personalizado:`,
      `${capitalize(order.garment)}, color ${lower(order.color)}, talle ${order.size}, estampa: ${order.zones.map(lower).join(' + ')}.`,
    ];
    if (order.notes) lines.push(`Notas: ${order.notes}`);
    lines.push('Te paso mi diseño en PNG por acá.');
    return lines.join('\n');
  }

  // Con algún precio provisorio (0) no se mandan montos.
  const showPrices = order.items.every((i) => i.unitPrice > 0);
  const lines = [`${greeting} Quiero consultar por:`];
  for (const i of order.items) {
    const price = showPrices ? `, ${formatPrice(i.unitPrice * i.qty)}` : '';
    lines.push(`• ${i.garment} · ${i.edition} N° ${i.model} (${i.code}), color ${lower(i.color)}, talle ${i.size} ×${i.qty}${price}`);
    if (baseUrl) lines.push(`  Ver foto: ${baseUrl}${productPath(i.code)}`);
  }
  if (showPrices && order.items.length) lines.push(`Total estimado: ${formatPrice(order.total)}`);
  return lines.join('\n');
}
