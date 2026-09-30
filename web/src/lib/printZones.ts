// Dónde se dibuja cada zona de estampa en la vista previa (viewBox 0 0 200 220): x, y, ancho, alto.
export type PreviewView = 'front' | 'back';

export const PREVIEW_ZONES: Record<PreviewView, Record<string, [number, number, number, number]>> = {
  // Pecho chico arriba a un costado y frente más abajo: se pueden elegir juntos sin pisarse.
  front: { frente: [70, 90, 60, 58], pecho: [118, 58, 20, 20] },
  back: { espalda: [64, 64, 72, 88] },
};
