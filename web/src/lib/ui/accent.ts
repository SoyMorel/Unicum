// Títulos con una palabra destacada: "Traenos tu *idea*" → partes normales y destacadas (degradé de la marca).
export type TitlePart = { accent: boolean; text: string };

export const titleParts = (title: string): TitlePart[] =>
  title.split(/(\*[^*]+\*)/).filter(Boolean).map((p) => (p.startsWith('*') ? { accent: true, text: p.slice(1, -1) } : { accent: false, text: p }));

// El mismo título sin los asteriscos (para etiquetas y lectores de pantalla).
export const plainTitle = (title: string) => title.split('*').join('');
