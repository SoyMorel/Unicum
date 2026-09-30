import { MAX_NOTES, type CustomLine } from './cart/cart';
import type { GarmentOption, Options, Pricing } from './schema';

export type CustomSelection = { garment: string; color: string; size: string; zones: string[]; notes?: string };

export { MAX_NOTES };

export function customizableGarments(options: Options): GarmentOption[] {
  return options.garments.filter((g) => g.customizable);
}

export function startingPrice(pricing: Pricing, garmentId: string): number {
  return pricing[garmentId]?.base ?? 0;
}

// Línea de carrito del diseño. null si falta algo o la combinación no existe.
export function buildCustomLine(sel: CustomSelection, options: Options): CustomLine | null {
  const garment = customizableGarments(options).find((g) => g.id === sel.garment);
  if (!garment || !garment.defaultColors.includes(sel.color) || !garment.defaultSizes.includes(sel.size)) return null;
  if (!options.colors.some((c) => c.id === sel.color)) return null;
  const zones = options.printZones.filter((z) => sel.zones.includes(z.id)).map((z) => z.id);
  if (!zones.length) return null;
  const notes = sel.notes?.trim().slice(0, MAX_NOTES);
  return { kind: 'custom', garment: garment.id, color: sel.color, size: sel.size, zones, ...(notes ? { notes } : {}), qty: 1 };
}
