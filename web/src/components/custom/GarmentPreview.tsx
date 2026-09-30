// Silueta de la prenda pintada del color elegido, con las zonas de estampa marcadas.
type View = 'front' | 'back';

type Props = {
  garment: string;
  garmentLabel: string;
  color: { hex: string; label: string };
  zones: string[];
  zoneLabels: Record<string, string>;
  view: View;
};

// Contornos simples (viewBox 0 0 200 220).
const SHAPES: Record<string, { body: string; front?: string[]; back?: string[] }> = {
  remera: {
    body: 'M62 22 L86 12 Q100 26 114 12 L138 22 L178 50 L160 80 L142 70 L142 204 L58 204 L58 70 L40 80 L22 50 Z',
    front: ['M86 12 Q100 30 114 12'],
    back: ['M86 12 Q100 20 114 12'],
  },
  musculosa: {
    body: 'M74 12 Q80 52 100 54 Q120 52 126 12 L142 16 Q140 62 152 84 L152 204 L48 204 L48 84 Q60 62 58 16 Z',
  },
  buzo: {
    body: 'M64 32 Q70 6 100 4 Q130 6 136 32 L176 58 L194 178 L170 184 L152 94 L150 204 L50 204 L48 94 L30 184 L6 178 L24 58 Z',
    front: ['M78 34 Q100 62 122 34', 'M70 152 L130 152 L140 190 L60 190 Z', 'M94 58 L94 84', 'M106 58 L106 84'],
    back: ['M76 32 Q100 78 124 32'],
  },
  'buzo-bebe': {
    body: 'M68 40 L88 32 Q100 44 112 32 L132 40 L166 66 L178 170 L158 174 L146 102 L144 196 L56 196 L54 102 L42 174 L22 170 L34 66 Z',
    front: ['M88 32 Q100 50 112 32'],
    back: ['M88 32 Q100 40 112 32'],
  },
};

// Dónde va cada zona en cada vista (x, y, ancho, alto).
const ZONES: Record<View, Record<string, [number, number, number, number]>> = {
  front: { frente: [70, 74, 60, 64], pecho: [112, 64, 22, 22] },
  back: { espalda: [64, 64, 72, 88] },
};

// Borde claro u oscuro según qué tan clara sea la prenda.
function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

export default function GarmentPreview({ garment, garmentLabel, color, zones, zoneLabels, view }: Props) {
  const shape = SHAPES[garment] ?? SHAPES.remera;
  const light = isLight(color.hex);
  const line = light ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.35)';
  const mark = light ? '#1a1030' : '#ffffff';
  const visible = Object.entries(ZONES[view]).filter(([id]) => zones.includes(id));
  const where = zones.map((z) => zoneLabels[z]?.toLowerCase()).filter(Boolean).join(' y ');
  const label = `Vista previa: ${garmentLabel} ${color.label.toLowerCase()}, ${view === 'front' ? 'de frente' : 'de espalda'}${where ? `, estampa en ${where}` : ''}`;
  const details = (view === 'front' ? shape.front : shape.back) ?? [];

  return (
    <svg className="preview" viewBox="0 0 200 220" role="img" aria-label={label}>
      <defs>
        <linearGradient id="preview-shade" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18"></stop>
          <stop offset="0.6" stopColor="#fff" stopOpacity="0"></stop>
          <stop offset="1" stopColor="#000" stopOpacity="0.25"></stop>
        </linearGradient>
      </defs>
      <path d={shape.body} fill={color.hex} stroke={line} strokeWidth="1.5" strokeLinejoin="round"></path>
      <path d={shape.body} fill="url(#preview-shade)"></path>
      {details.map((d) => (
        <path key={d} d={d} fill="none" stroke={line} strokeWidth="1.2" strokeLinecap="round"></path>
      ))}
      {visible.map(([id, [x, y, w, h]]) => (
        <g key={id} className="preview__zone">
          <rect x={x} y={y} width={w} height={h} rx="4" fill={mark} fillOpacity="0.12" stroke={mark} strokeWidth="1.2" strokeDasharray="4 3"></rect>
          {w > 30 && (
            <text x={x + w / 2} y={y + h / 2 + 3} textAnchor="middle" fontSize="8" fill={mark} opacity="0.8">
              {zoneLabels[id]}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
