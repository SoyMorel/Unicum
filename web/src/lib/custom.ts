import { MAX_NOTES, type CustomLine } from './cart/cart';
import { findVersion, resolveVersions, versionSizes } from './pricing';
import type { GarmentOption, Options, Pricing } from './schema';

export type CustomSelection = { garment: string; version: string; color: string; size: string; zones: string[]; notes?: string };

export { MAX_NOTES };

export function customizableGarments(options: Options): GarmentOption[] {
  return options.garments.filter((g) => g.customizable);
}

// Línea de carrito del diseño. null si falta algo o la combinación no existe (el talle se valida contra la versión).
export function buildCustomLine(sel: CustomSelection, options: Options, pricing: Pricing): CustomLine | null {
  const garment = customizableGarments(options).find((g) => g.id === sel.garment);
  if (!garment || !garment.defaultColors.includes(sel.color)) return null;
  if (!options.colors.some((c) => c.id === sel.color)) return null;
  const version = findVersion(resolveVersions(pricing, options, garment.id), sel.version);
  if (!version || !versionSizes(version).includes(sel.size)) return null;
  const zones = options.printZones.filter((z) => sel.zones.includes(z.id)).map((z) => z.id);
  if (!zones.length) return null;
  const notes = sel.notes?.trim().slice(0, MAX_NOTES);
  return { kind: 'custom', garment: garment.id, version: version.id, color: sel.color, size: sel.size, zones, ...(notes ? { notes } : {}), qty: 1 };
}
