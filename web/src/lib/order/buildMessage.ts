import { formatPrice } from '../pricing';
import { productPath } from '../product';
import type { Order } from './types';

const lower = (s: string) => s.toLocaleLowerCase('es-AR');
const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('es-AR') + s.slice(1);
const sizeLabel = (size: string, special: boolean) => (special ? `${size} (especial)` : size);

type MessageOptions = {
  greeting?: string;
  // Dirección del sitio (ej. "https://unicum.com.ar"): con ella cada ítem lleva el link a su foto.
  baseUrl?: string;
};

export function buildMessage(order: Order, { greeting = 'Hola Unicum!', baseUrl }: MessageOptions = {}): string {
  const lines = [`${greeting} Quiero consultar por:`];

  // Con algún precio provisorio (0) no se mandan montos.
  const showPrices = order.items.length > 0 && order.items.every((i) => i.unitPrice > 0);
  for (const i of order.items) {
    const price = showPrices ? `, ${formatPrice(i.unitPrice * i.qty)}` : '';
    lines.push(`• ${i.garment} ${lower(i.version)} · ${i.edition} N° ${i.model}, color ${lower(i.color)}, talle ${sizeLabel(i.size, i.special)} ×${i.qty}${price}`);
    if (baseUrl) lines.push(`  Ver foto: ${baseUrl}${productPath(i.productId)}`);
  }

  if (order.custom.length) {
    lines.push('Diseños personalizados:');
    for (const c of order.custom) {
      lines.push(`• ${capitalize(c.garment)} ${lower(c.version)}, color ${lower(c.color)}, talle ${sizeLabel(c.size, c.special)} ×${c.qty}, estampa: ${c.zones.map(lower).join(' + ')}`);
      if (c.notes) lines.push(`  Notas: ${c.notes}`);
    }
  }

  if (showPrices) {
    const aside = order.custom.length ? ' (los diseños personalizados se cotizan aparte)' : '';
    lines.push(`Total estimado: ${formatPrice(order.total)}${aside}`);
  }
  if (order.custom.length) lines.push('Te paso mi diseño en PNG por acá.');
  return lines.join('\n');
}
