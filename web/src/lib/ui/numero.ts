// Número de paso o de trabajo con dos cifras: 1 → "01", 12 → "12".
export const dosCifras = (n: number): string => String(n).padStart(2, '0');
