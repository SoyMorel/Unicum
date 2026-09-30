import { useState, type CSSProperties } from 'react';
import { addToCart } from '../../lib/cart/store';
import { buildCustomLine, customizableGarments, MAX_NOTES, startingPrice } from '../../lib/custom';
import { formatPrice } from '../../lib/pricing';
import type { Options, Pricing } from '../../lib/schema';
import { glowHandlers } from '../../lib/ui/glow';
import GarmentPreview from './GarmentPreview';
import '../../styles/glow-button.css';
import '../../styles/options.css';
import './CustomBuilder.css';

type Props = { options: Options; pricing: Pricing };
type View = 'front' | 'back';

const preferredSize = (sizes: string[]) => (sizes.includes('M') ? 'M' : sizes[0] ?? '');

export default function CustomBuilder({ options, pricing }: Props) {
  const garments = customizableGarments(options);
  const colorById = new Map(options.colors.map((c) => [c.id, c]));
  const zoneLabels = Object.fromEntries(options.printZones.map((z) => [z.id, z.label]));

  const [garmentId, setGarmentId] = useState(garments[0]?.id ?? '');
  const garment = garments.find((g) => g.id === garmentId) ?? garments[0];
  const [color, setColor] = useState(garment?.defaultColors[0] ?? '');
  const [size, setSize] = useState(preferredSize(garment?.defaultSizes ?? []));
  const [zones, setZones] = useState<string[]>(['frente']);
  const [notes, setNotes] = useState('');
  const [view, setView] = useState<View>('front');

  if (!garment) return null;

  // Al cambiar de prenda, color y talle pasan a uno que exista en la nueva.
  function pickGarment(id: string) {
    const next = garments.find((g) => g.id === id);
    if (!next) return;
    setGarmentId(id);
    if (!next.defaultColors.includes(color)) setColor(next.defaultColors[0]);
    if (!next.defaultSizes.includes(size)) setSize(preferredSize(next.defaultSizes));
  }

  function toggleZone(id: string) {
    const adding = !zones.includes(id);
    setZones(adding ? [...zones, id] : zones.filter((z) => z !== id));
    if (adding) setView(id === 'espalda' ? 'back' : 'front');
  }

  const line = buildCustomLine({ garment: garment.id, color, size, zones, notes }, options);
  const price = startingPrice(pricing, garment.id);
  const colorOption = colorById.get(color) ?? { hex: '#0b0b0b', label: color };

  // El diseño se suma al carrito y viaja en el mismo WhatsApp que los productos del Shop.
  function add() {
    if (!line) return;
    addToCart(line, `Diseño personalizado (${garment.label.toLowerCase()})`);
    setNotes('');
  }

  return (
    <div className="builder" data-builder>
      <div className="builder__preview">
        <GarmentPreview garment={garment.id} garmentLabel={garment.label} color={colorOption} zones={zones} zoneLabels={zoneLabels} view={view} />
        <div className="builder__views" role="group" aria-label="Ver la prenda">
          <button type="button" aria-pressed={view === 'front'} onClick={() => setView('front')}>Frente</button>
          <button type="button" aria-pressed={view === 'back'} onClick={() => setView('back')}>Espalda</button>
        </div>
      </div>

      <form className="builder__form" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <fieldset className="builder__group">
          <legend>1. Prenda</legend>
          <div className="builder__options">
            {garments.map((g) => (
              <label key={g.id} className="chip">
                <input type="radio" name="custom-garment" value={g.id} checked={garment.id === g.id} onChange={() => pickGarment(g.id)} />
                <span>{g.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="builder__group">
          <legend>2. Color</legend>
          <div className="builder__options">
            {garment.defaultColors.map((id) => {
              const c = colorById.get(id);
              if (!c) return null;
              return (
                <label key={id} className="swatch" title={c.label}>
                  <input type="radio" name="custom-color" value={id} checked={color === id} onChange={() => setColor(id)} />
                  <span className="swatch__dot" style={{ '--swatch': c.hex } as CSSProperties}></span>
                  <span className="sr-only">{c.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="builder__group">
          <legend>3. Talle</legend>
          <div className="builder__options">
            {garment.defaultSizes.map((s) => (
              <label key={s} className="chip">
                <input type="radio" name="custom-size" value={s} checked={size === s} onChange={() => setSize(s)} />
                <span>{s}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="builder__group">
          <legend>4. Estampa</legend>
          <div className="builder__options">
            {options.printZones.map((z) => (
              <label key={z.id} className="chip">
                <input type="checkbox" name="custom-zone" value={z.id} checked={zones.includes(z.id)} onChange={() => toggleZone(z.id)} />
                <span>{z.label}</span>
              </label>
            ))}
          </div>
          {!zones.length && <p className="builder__hint" role="alert">Elegí al menos una zona de estampa.</p>}
        </fieldset>

        <label className="builder__notes">
          <span>Contanos tu idea (opcional)</span>
          <textarea value={notes} maxLength={MAX_NOTES} rows={3} placeholder="Ej: letras doradas, el diseño va chico arriba a la izquierda…" onChange={(e) => setNotes(e.target.value)}></textarea>
        </label>

        <div className="builder__footer">
          <p className="builder__price">{price > 0 ? `Desde ${formatPrice(price)}` : 'Precio a consultar'}</p>
          <button type="submit" className="glow-btn builder__send" disabled={!line} {...glowHandlers}>
            <span>Agregar al carrito</span>
          </button>
        </div>
        <p className="builder__note">Podés sumar varios diseños y productos del Shop: todo viaja junto en un solo WhatsApp. Después mandanos tu diseño en PNG por ahí.</p>
      </form>
    </div>
  );
}
