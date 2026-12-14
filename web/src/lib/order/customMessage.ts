import type { CustomDesign } from '../custom';
import type { Options } from '../schema';
import { isSpecialSize, resolveVersions } from '../versions';

const lower = (s: string) => s.toLocaleLowerCase('es-AR');

// Mensaje de WhatsApp de un diseño de "Personalizá": solo texto, sin precios (se cotiza por el chat).
export function buildCustomMessage(design: CustomDesign, options: Options, greeting: string): string {
  const garment = options.garments.find((g) => g.id === design.garment);
  const version = resolveVersions(options, design.garment).find((v) => v.id === design.version);
  const zoneLabel = (id: string) => options.printZones.find((z) => z.id === id)?.label ?? id;
  const colorLabel = options.colors.find((c) => c.id === design.color)?.label ?? design.color;
  const special = version ? isSpecialSize(version, design.size) : false;

  const lines = [`${greeting} Quiero mi diseño personalizado:`];
  lines.push(`• ${garment?.label ?? design.garment} ${lower(version?.label ?? design.version)}, color ${lower(colorLabel)}, talle ${design.size}${special ? ' (especial)' : ''}, estampa: ${design.zones.map((z) => lower(zoneLabel(z))).join(' + ')}`);
  if (design.notes) lines.push(`  Notas: ${design.notes}`);
  lines.push('Te paso mi dibujo o mi logo por acá.');
  return lines.join('\n');
}
