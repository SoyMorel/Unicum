export type CartLine = { productId: string; color: string; size: string; qty: number };

export const MAX_QTY = 99;

const clampQty = (qty: number) => Math.min(MAX_QTY, qty);

export const lineKey = (line: Pick<CartLine, 'productId' | 'color' | 'size'>) =>
  `${line.productId}|${line.color}|${line.size}`;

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

export function pruneLines(lines: CartLine[], validIds: Set<string>): CartLine[] {
  return lines.filter((l) => validIds.has(l.productId));
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}

const isLine = (v: unknown): v is CartLine => {
  if (!v || typeof v !== 'object') return false;
  const l = v as Record<string, unknown>;
  return typeof l.productId === 'string' && typeof l.color === 'string' && typeof l.size === 'string'
    && Number.isInteger(l.qty) && (l.qty as number) >= 1 && (l.qty as number) <= MAX_QTY;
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
