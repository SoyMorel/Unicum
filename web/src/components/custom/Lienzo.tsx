// La prenda (foto real si ya está, si no el dibujo de muestra) con el dibujo de la persona puesto en cada zona elegida.
// Sin dibujo, cada zona se marca con una línea de puntos y su nombre.
import { PRENDAS, esClaro, siluetaSvg, type Vista } from '../../lib/armador/prendas';
import { fotoDe } from '../../lib/armador/fotos';

type Props = {
  prenda: string;
  prendaLabel: string;
  color: { id: string; hex: string; label: string };
  vista: Vista;
  zonas: string[];
  zoneLabels: Record<string, string>;
  dibujo: string | null;
};

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

export default function Lienzo({ prenda, prendaLabel, color, vista, zonas, zoneLabels, dibujo }: Props) {
  const base = fotoDe(prenda, color.id, vista) ?? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(siluetaSvg(prenda, vista, color.hex))}`;
  const visibles = Object.entries(PRENDAS[prenda]?.zonas[vista] ?? {}).filter(([id]) => zonas.includes(id));
  const donde = zonas.map((z) => zoneLabels[z]?.toLowerCase()).filter(Boolean).join(' y ');
  const label = `Vista previa: ${prendaLabel} ${color.label.toLowerCase()}, ${vista === 'front' ? 'de frente' : 'de espalda'}`
    + `${dibujo ? ', con tu dibujo' : ''}${donde ? ` en ${donde}` : ''}`;

  return (
    <div className={`lienzo${esClaro(color.hex) ? ' is-claro' : ''}`} role="img" aria-label={label}>
      <img className="lienzo__base" src={base} alt="" draggable={false} />
      {visibles.map(([id, [x, y, w, h]]) => (
        <div key={id} className={`lienzo__zona${dibujo ? ' has-dibujo' : ''}`} style={{ left: pct(x, 200), top: pct(y, 220), width: pct(w, 200), height: pct(h, 220) }}>
          {dibujo
            ? <img className="lienzo__dibujo" src={dibujo} alt="" data-dibujo draggable={false} />
            : w > 30 && <span className="lienzo__marca">{zoneLabels[id]}</span>}
        </div>
      ))}
    </div>
  );
}
