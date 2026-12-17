import type { z } from 'zod';

// Cada problema que encontró zod, en una línea: "campo.subcampo: mensaje" ("(raíz)" si es el archivo entero).
export const issueLines = (error: z.ZodError): string[] =>
  error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`);

// Valida un valor y, si falla, anota sus problemas en la lista (con el nombre del archivo adelante) en vez de cortar:
// así el build muestra todos los errores juntos.
export function collectingParse(issues: string[]) {
  return function parse<S extends z.ZodType>(schema: S, value: unknown, label: string): z.output<S> | undefined {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    issues.push(`${label}: ${issueLines(result.error).join('; ')}`);
    return undefined;
  };
}
