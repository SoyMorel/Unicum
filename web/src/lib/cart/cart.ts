// Un producto del Shop. version: la elegida (línea clásica, premium, niño…), id de pricing.json.
// (Los carritos guardados antes de los diseños no tienen "kind", y los de antes de las versiones no tienen "version".)
export type CatalogLine = { kind?: 'catalog'; productId: string; version?: string; color: string; size: string; qty: number };
// Un diseño personalizado armado en "Personalizá" (ids de options.json y pricing.json).
export type CustomLine = { kind: 'custom'; garment: string; version?: string; color: string; size: string; zones: string[]; notes?: string; qty: number };
export type CartLine = CatalogLine | CustomLine;

export const MAX_QTY = 99;
export const MAX_NOTES = 300;

export const isCustomLine = (line: CartLine): line is CustomLine => line.kind === 'custom';

const clampQty = (qty: number) => Math.min(MAX_QTY, qty);

// Dos líneas con la misma clave son el mismo ítem: se suman.
export const lineKey = (line: CartLine) =>
  isCustomLine(line)
    ? `custom|${line.garment}|${line.version ?? ''}|${line.color}|${line.size}|${[...line.zones].sort().join('+')}|${line.notes ?? ''}`
    : `${line.productId}|${line.version ?? ''}|${line.color}|${line.size}`;

export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  const key = lineKey(line);
  if (!lines.some((l) => lineKey(l) === key)) return [...lines, { ...line, qty: clampQty(line.qty) }];
  return lines.map((l) => (lineKey(l) === key ? { ...l, qty: clampQty(l.qty + line.qty) } : l));
}

export function setQty(lines: CartLine[], key: string, qty: number): CartLine[] {
  if (qty <= 0) return removeLine(lines, key);
  return lines.map((l) => (lineKey(l) === key ? { ...l, qty: clampQty(qty) } : l));
}

export function removeLine(lines: CartLine[], key: string): CartLine[] {
  return lines.filter((l) => lineKey(l) !== key);
}

export function pruneLines(lines: CartLine[], keep: (line: CartLine) => boolean): CartLine[] {
  return lines.filter(keep);
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}

const isQty = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= MAX_QTY;
const isStr = (v: unknown): v is string => typeof v === 'string';

const isLine = (v: unknown): v is CartLine => {
  if (!v || typeof v !== 'object') return false;
  const l = v as Record<string, unknown>;
  if (!isQty(l.qty) || !isStr(l.color) || !isStr(l.size)) return false;
  if (l.version !== undefined && !isStr(l.version)) return false;
  if (l.kind === 'custom') {
    return isStr(l.garment) && Array.isArray(l.zones) && l.zones.length > 0 && l.zones.every(isStr)
      && (l.notes === undefined || (isStr(l.notes) && l.notes.length <= MAX_NOTES));
  }
  return (l.kind === undefined || l.kind === 'catalog') && isStr(l.productId);
};

// Lo guardado en el navegador puede estar roto o ser de otra versión del sitio.
export function decodeCart(raw: string | undefined): CartLine[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isLine) : [];
  } catch {
    return [];
  }
}
