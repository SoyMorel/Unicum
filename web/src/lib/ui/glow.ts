import type { PointerEvent } from 'react';

// Brillo que sigue al puntero (estilo del botón "Ediciones limitadas" original).
// La suavidad la da la transición de CSS de --glow-x/--glow-y (ver glow-button.css).
function onPointerMove(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--glow-x', `${((e.clientX - r.left) / r.width) * 100}%`);
  el.style.setProperty('--glow-y', `${((e.clientY - r.top) / r.height) * 100}%`);
}

function onPointerLeave(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--glow-x', '50%');
  e.currentTarget.style.setProperty('--glow-y', '50%');
}

export const glowHandlers = { onPointerMove, onPointerLeave };
