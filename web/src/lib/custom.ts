import { resolveVersions, versionSizes } from './versions';
import type { GarmentOption, Options } from './schema';

// Lo que la persona eligió en el armador de "Personalizá".
export type CustomDesign = { garment: string; version: string; color: string; size: string; zones: string[]; notes?: string };

// Largo máximo de las notas del diseño.
export const MAX_NOTES = 300;

export function customizableGarments(options: Options): GarmentOption[] {
  return options.garments.filter((g) => g.customizable);
}

// Las zonas de estampa de una prenda, en el orden de options.json (la gorra no tiene "pecho chico").
export function zonasDe(garment: Pick<GarmentOption, 'zones'>, options: Pick<Options, 'printZones'>) {
  return options.printZones.filter((z) => !garment.zones || garment.zones.includes(z.id));
}

// El diseño validado. null si falta algo o la combinación no existe (el talle se valida contra la versión).
export function buildCustomDesign(sel: CustomDesign, options: Options): CustomDesign | null {
  const garment = customizableGarments(options).find((g) => g.id === sel.garment);
  if (!garment || !garment.defaultColors.includes(sel.color)) return null;
  if (!options.colors.some((c) => c.id === sel.color)) return null;
  const version = resolveVersions(options, garment.id).find((v) => v.id === sel.version);
  if (!version || !versionSizes(version).includes(sel.size)) return null;
  const zones = zonasDe(garment, options).filter((z) => sel.zones.includes(z.id)).map((z) => z.id);
  if (!zones.length) return null;
  const notes = sel.notes?.trim().slice(0, MAX_NOTES);
  return { garment: garment.id, version: version.id, color: sel.color, size: sel.size, zones, ...(notes ? { notes } : {}) };
}
