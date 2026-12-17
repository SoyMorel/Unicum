import type { CustomDesign } from '../custom';
import type { Options } from '../schema';
import { isSpecialSize, resolveVersions } from '../versions';

const lower = (s: string) => s.toLocaleLowerCase('es-AR');

// Mensaje de WhatsApp de un diseño de "Personalizá": solo texto, sin precios (se cotiza por el chat).
// conFoto: la persona armó la prenda con su dibujo y se guardó la foto para mandarla por el chat.
export function buildCustomMessage(design: CustomDesign, options: Options, greeting: string, extra: { conFoto?: boolean } = {}): string {
  const garment = options.garments.find((g) => g.id === design.garment);
  const version = resolveVersions(options, design.garment).find((v) => v.id === design.version);
  const zoneLabel = (id: string) => options.printZones.find((z) => z.id === id)?.label ?? id;
  const colorLabel = options.colors.find((c) => c.id === design.color)?.label ?? design.color;
  const special = version ? isSpecialSize(version, design.size) : false;

  const lines = [`${greeting} Quiero mi diseño personalizado:`];
  // Talle único (la gorra): ni versión ni talle, no hay nada que elegir.
  const unico = !!version && version.sizes.length === 1 && !version.specialSizes.length;
  const prenda = unico ? (garment?.label ?? design.garment) : `${garment?.label ?? design.garment} ${lower(version?.label ?? design.version)}`;
  const talle = unico ? '' : `, talle ${design.size}${special ? ' (especial)' : ''}`;
  lines.push(`• ${prenda}, color ${lower(colorLabel)}${talle}, estampa: ${design.zones.map((z) => lower(zoneLabel(z))).join(' + ')}`);
  // Cada renglón de las notas va corrido, debajo de "Notas:" (bitácora 66).
  if (design.notes) lines.push(`  Notas: ${design.notes.replace(/\n/g, '\n    ')}`);
  lines.push(extra.conFoto ? 'Te mando la foto de mi prenda armada.' : 'Te paso mi dibujo o mi logo por acá.');
  return lines.join('\n');
}
