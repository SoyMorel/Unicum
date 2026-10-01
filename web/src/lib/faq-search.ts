// Búsqueda de preguntas frecuentes. Va aparte (sin zod) porque también corre en el navegador.

// Para buscar sin importar tildes ni mayúsculas: "Envíos" → "envios".
export const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Cada palabra buscada tiene que estar en la pregunta o en la respuesta.
export function matchesQuery(item: { question: string; answer: string }, query: string): boolean {
  const haystack = normalize(`${item.question} ${item.answer}`);
  return normalize(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}
