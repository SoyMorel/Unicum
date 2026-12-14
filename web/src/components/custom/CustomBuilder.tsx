import { useState, type CSSProperties } from 'react';
import site from '../../data/site.json';
import { buildCustomDesign, customizableGarments, MAX_NOTES } from '../../lib/custom';
import { buildCustomMessage } from '../../lib/order/customMessage';
import { whatsappUrl } from '../../lib/order/whatsapp';
import { trackWhatsapp } from '../../lib/analytics';
import { resolveVersions, versionSizes } from '../../lib/versions';
import type { Options } from '../../lib/schema';
import { glowHandlers } from '../../lib/ui/glow';
import GarmentPreview from './GarmentPreview';
import '../../styles/glow-button.css';
import '../../styles/options.css';
import './CustomBuilder.css';

type Props = { options: Options };
type View = 'front' | 'back';

const preferredSize = (sizes: string[]) => (sizes.includes('M') ? 'M' : sizes[0] ?? '');

export default function CustomBuilder({ options }: Props) {
  const garments = customizableGarments(options);
  const colorById = new Map(options.colors.map((c) => [c.id, c]));
  const zoneLabels = Object.fromEntries(options.printZones.map((z) => [z.id, z.label]));

  const versionsOf = (id: string) => resolveVersions(options, id);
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

  const design = buildCustomDesign({ garment: garment.id, version: version.id, color, size, zones, notes }, options);
  const colorOption = colorById.get(color) ?? { hex: '#0b0b0b', label: color };

  // El diseño viaja directo a WhatsApp como texto. Se abre sin await previo: si no, el navegador bloquea la ventana.
  function send() {
    if (!design) return;
    window.open(whatsappUrl(site.whatsapp, buildCustomMessage(design, options, site.whatsappGreeting)), '_blank', 'noopener');
    trackWhatsapp({ boton: 'Quiero mi diseño', seccion: 'armador', prenda: garment.id });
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

      <form className="builder__form" onSubmit={(e) => { e.preventDefault(); send(); }}>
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
              {versions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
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
          {version.specialSizes.length > 0 && (
            <>
              <p className="builder__special">Talles especiales</p>
              <div className="builder__options">
                {version.specialSizes.map((s) => (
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
          <legend>5. Dónde va tu dibujo</legend>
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
          <span>Contanos tu idea (si querés)</span>
          <textarea value={notes} maxLength={MAX_NOTES} rows={3} placeholder="Ej: letras doradas, el diseño va chico arriba a la izquierda…" onChange={(e) => setNotes(e.target.value)}></textarea>
        </label>

        <div className="builder__footer">
          <button type="submit" className="glow-btn builder__send" disabled={!design} {...glowHandlers}>
            <span>Quiero mi diseño</span>
          </button>
        </div>
        <p className="builder__note">Te respondemos por WhatsApp. Ahí nos mandás tu dibujo o tu logo, como lo tengas.</p>
      </form>
    </div>
  );
}
