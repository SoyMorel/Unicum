import type { CustomOrder } from './order/types';
import type { GarmentOption, Options, Pricing } from './schema';

export type CustomSelection = { garment: string; color: string; size: string; zones: string[]; notes?: string };

export const MAX_NOTES = 300;

export function customizableGarments(options: Options): GarmentOption[] {
  return options.garments.filter((g) => g.customizable);
}

export function startingPrice(pricing: Pricing, garmentId: string): number {
  return pricing[garmentId]?.base ?? 0;
}

// Pedido con etiquetas legibles. null si falta algo o la combinación no existe.
export function buildCustomOrder(sel: CustomSelection, options: Options, now: Date = new Date()): CustomOrder | null {
  const garment = customizableGarments(options).find((g) => g.id === sel.garment);
  const color = options.colors.find((c) => c.id === sel.color);
  if (!garment || !color || !garment.defaultColors.includes(color.id) || !garment.defaultSizes.includes(sel.size)) return null;
  const zones = options.printZones.filter((z) => sel.zones.includes(z.id)).map((z) => z.label);
  if (!zones.length) return null;
  const notes = sel.notes?.trim().slice(0, MAX_NOTES);
  return {
    kind: 'custom',
    createdAt: now.toISOString(),
    garment: garment.label,
    color: color.label,
    size: sel.size,
    zones,
    ...(notes ? { notes } : {}),
  };
}
