import { useState, type CSSProperties } from 'react';
import { addToCart } from '../../lib/cart/store';
import { buildCustomLine, customizableGarments, MAX_NOTES } from '../../lib/custom';
import { formatPrice, resolveVersions, versionPrice, versionSizes } from '../../lib/pricing';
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

  const versionsOf = (id: string) => resolveVersions(pricing, options, id);
  const [garmentId, setGarmentId] = useState(garments[0]?.id ?? '');
  const garment = garments.find((g) => g.id === garmentId) ?? garments[0];
  const versions = garment ? versionsOf(garment.id) : [];
  const [versionId, setVersionId] = useState(versions[0]?.id ?? '');
  const version = versions.find((v) => v.id === versionId) ?? versions[0];
  const sizes = version ? versionSizes(version) : [];
  const [color, setColor] = useState(garment?.defaultColors[0] ?? '');
  const [size, setSize] = useState(preferredSize(sizes));
  const [zones, setZones] = useState<string[]>(['frente']);
  const [notes, setNotes] = useState('');
  const [view, setView] = useState<View>('front');

  if (!garment || !version) return null;

  // Al cambiar de prenda, versión, color y talle pasan a uno que exista en la nueva.
  function pickGarment(id: string) {
    const next = garments.find((g) => g.id === id);
    if (!next) return;
    setGarmentId(id);
    if (!next.defaultColors.includes(color)) setColor(next.defaultColors[0]);
    const nextVersion = versionsOf(id)[0];
    setVersionId(nextVersion?.id ?? '');
    const nextSizes = nextVersion ? versionSizes(nextVersion) : [];
    if (!nextSizes.includes(size)) setSize(preferredSize(nextSizes));
  }

  // Al cambiar de versión (por ejemplo, de adulto a niño), el talle pasa a uno que exista.
  function pickVersion(id: string) {
    const next = versions.find((v) => v.id === id);
    if (!next) return;
    setVersionId(id);
    const nextSizes = versionSizes(next);
    if (!nextSizes.includes(size)) setSize(preferredSize(nextSizes));
  }

  function toggleZone(id: string) {
    const adding = !zones.includes(id);
    setZones(adding ? [...zones, id] : zones.filter((z) => z !== id));
    if (adding) setView(id === 'espalda' ? 'back' : 'front');
  }

  const line = buildCustomLine({ garment: garment.id, version: version.id, color, size, zones, notes }, options, pricing);
  const price = sizes.includes(size) ? versionPrice(version, size) : version.price;
  const colorOption = colorById.get(color) ?? { hex: '#0b0b0b', label: color };

  // El diseño se suma al carrito y viaja en el mismo WhatsApp que los productos del Shop.
  function add() {
    if (!line) return;
    addToCart(line, `Diseño personalizado (${garment.label.toLowerCase()} ${version.label.toLowerCase()})`);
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

        {versions.length > 1 && (
          <div className="builder__group">
            <label className="builder__label" htmlFor="custom-version">2. Versión</label>
            <select id="custom-version" className="builder__select" value={version.id} onChange={(e) => pickVersion(e.target.value)} data-version>
              {versions.map((v) => <option key={v.id} value={v.id}>{`${v.label} · desde ${formatPrice(v.price)}`}</option>)}
            </select>
          </div>
        )}

        <fieldset className="builder__group">
          <legend>3. Color</legend>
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
          <legend>4. Talle</legend>
          <div className="builder__options">
            {version.sizes.map((s) => (
              <label key={s} className="chip">
                <input type="radio" name="custom-size" value={s} checked={size === s} onChange={() => setSize(s)} />
                <span>{s}</span>
              </label>
            ))}
          </div>
          {version.special && (
            <>
              <p className="builder__special">Talles especiales · desde {formatPrice(version.special.price)}</p>
              <div className="builder__options">
                {version.special.sizes.map((s) => (
                  <label key={s} className="chip">
                    <input type="radio" name="custom-size" value={s} checked={size === s} onChange={() => setSize(s)} />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </fieldset>

        <fieldset className="builder__group">
          <legend>5. Estampa</legend>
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
        <p className="builder__note">El precio final depende de lo que quieras armar: te lo confirmamos por WhatsApp. Podés sumar varios diseños y productos del Shop, todo viaja junto en un solo mensaje. Después mandanos tu diseño en PNG por ahí.</p>
      </form>
    </div>
  );
}
