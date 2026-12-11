import type { Options } from './schema';

// Una versión de una prenda, lista para usar: con los talles reales (no el nombre del grupo). Sin precio.
export type GarmentVersion = { id: string; label: string; sizes: string[]; specialSizes: string[] };

// Las versiones de una prenda según options.json, con sus talles sacados de "sizeSets".
export function resolveVersions(options: Pick<Options, 'versions' | 'sizeSets'>, garment: string): GarmentVersion[] {
  return (options.versions[garment] ?? []).map((v) => ({
    id: v.id,
    label: v.label,
    sizes: options.sizeSets[v.sizes] ?? [],
    specialSizes: v.specialSizes ? options.sizeSets[v.specialSizes] ?? [] : [],
  }));
}

// Todos los talles de una versión: los comunes y después los especiales.
export const versionSizes = (v: GarmentVersion): string[] => [...v.sizes, ...v.specialSizes];

export const isSpecialSize = (v: GarmentVersion, size: string): boolean =>
  !v.sizes.includes(size) && v.specialSizes.includes(size);
