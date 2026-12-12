// Fondo de partículas 3D (basado en <Particles /> de React Bits, con ogl).
// Agregados para UNICUM: reacciona a cada paso de la historia (evento "story:step"), sigue al mouse,
// se pausa cuando no se ve, queda quieto con "reducir movimiento", y en algunos pasos una parte
// de las partículas viaja a dibujar una figura en contorno (como una constelación) y pasa de una figura a la otra.
import { useEffect, useRef } from 'react';
import { mountParticles } from './particlesSky';

type Props = { colors: string[] };

// En la primera visita el loader de UNICUM tapa la página hasta que el fondo está listo (evento
// "particles:ready"); en las siguientes, las partículas aparecen con un fundido. Todo el 3D vive en particlesSky.ts.
export default function Particles({ colors }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? mountParticles(ref.current, colors) : undefined), [colors]);
  return <div ref={ref} className="particles" aria-hidden="true"></div>;
}
