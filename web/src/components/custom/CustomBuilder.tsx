// Armador de "Personalizá" (bitácora 38): elegís la prenda, el color, el talle y dónde va tu dibujo; subís tu dibujo y lo
// ves puesto en la prenda. Al mandarlo se guarda la foto de tu prenda y se abre WhatsApp con el pedido escrito.
// El dibujo nunca sale de tu navegador: no se sube a ningún servidor (lo mandás vos por el chat).
import { useEffect, useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import site from '../../data/site.json';
import { buildCustomDesign, customizableGarments, MAX_NOTES, zonasDe } from '../../lib/custom';
import { buildCustomMessage } from '../../lib/order/customMessage';
import { whatsappUrl } from '../../lib/order/whatsapp';
import { trackWhatsapp } from '../../lib/analytics';
import { resolveVersions, versionSizes } from '../../lib/versions';
import type { Options } from '../../lib/schema';
import { glowHandlers } from '../../lib/ui/glow';
import { PRENDAS, type Vista } from '../../lib/armador/prendas';
import { imagenBase } from '../../lib/armador/fotos';
import type { Dibujo } from '../../lib/armador/imagen';
import Lienzo from './Lienzo';
import '../../styles/glow-button.css';
import '../../styles/options.css';
import './CustomBuilder.css';

type Props = { options: Options };

const ACEPTA = 'image/png,image/jpeg,image/webp';
const preferredSize = (sizes: string[]) => (sizes.includes('M') ? 'M' : sizes[0] ?? '');

const AVISO = {
  quitado: 'Le sacamos el fondo para que se vea mejor. Si algo no quedó perfecto, tranqui: antes de estampar lo dejamos impecable.',
  foto: 'Tu imagen tiene un fondo con muchos colores y la dejamos así. Tranqui: antes de estampar la preparamos nosotros.',
  transparente: 'Tu dibujo ya viene sin fondo. ¡Perfecto!',
};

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
  const [view, setView] = useState<Vista>('front');

  // El dibujo de la persona: el original y, si tenía fondo liso, sin fondo.
  const [dibujo, setDibujo] = useState<Dibujo | null>(null);
  const [sinFondo, setSinFondo] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  // La foto de la prenda armada, lista para guardar al tocar "Quiero mi diseño".
  const [foto, setFoto] = useState<string | null>(null);
  // Si la foto no se pudo armar, igual se puede mandar el pedido escrito (el botón no queda apagado; bitácora 63).
  const [fotoFallo, setFotoFallo] = useState(false);
  // Cartel que avisa que la foto quedó guardada, antes de abrir WhatsApp (bitácora 42).
  const [cartel, setCartel] = useState(false);
  const cartelRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = cartelRef.current;
    if (!d) return;
    if (cartel && !d.open) d.showModal();
    if (!cartel && d.open) d.close();
  }, [cartel]);

  const dibujoUrl = dibujo ? (sinFondo && dibujo.sinFondo) || dibujo.original : null;
  const zonasPrenda = garment ? zonasDe(garment, options) : [];
  const design = garment && version ? buildCustomDesign({ garment: garment.id, version: version.id, color, size, zones, notes }, options) : null;
  const colorOption = colorById.get(color) ?? { id: color, hex: '#0b0b0b', label: color };

  // Arma la foto de la prenda con el dibujo (cada lado que lleva dibujo). Se rehace si cambia algo.
  useEffect(() => {
    setFoto(null);
    setFotoFallo(false);
    if (!dibujoUrl || !garment || !design) return;
    let vale = true;
    let hecha: string | null = null;
    const lados = (['front', 'back'] as Vista[])
      .map((vista) => ({ vista, zonas: design.zones.filter((z) => PRENDAS[garment.id]?.zonas[vista][z]) }))
      .filter((l) => l.zonas.length)
      .map((l) => ({ ...l, base: imagenBase(garment.id, colorOption, l.vista) }));
    import('../../lib/armador/imagen')
      .then(({ armarFoto }) => armarFoto(garment.id, lados, dibujoUrl, `${garment.label} · color ${colorOption.label.toLowerCase()}`))
      .then((blob) => {
        if (!vale) return;
        hecha = URL.createObjectURL(blob);
        setFoto(hecha);
      })
      .catch(() => { if (vale) setFotoFallo(true); });
    // La foto anterior se borra de la memoria cuando se arma otra (o al irse de la página).
    return () => {
      vale = false;
      if (hecha) URL.revokeObjectURL(hecha);
    };
  }, [dibujoUrl, garment?.id, colorOption.id, design?.zones.join()]);

  // Lo mismo con el dibujo: al elegir otro (o al irse), el anterior se borra de la memoria.
  useEffect(() => () => {
    if (!dibujo) return;
    URL.revokeObjectURL(dibujo.original);
    if (dibujo.sinFondo) URL.revokeObjectURL(dibujo.sinFondo);
  }, [dibujo]);

  if (!garment || !version) return null;

  // Al cambiar de prenda: versión, color, talle y zonas pasan a unos que existan en la nueva.
  function pickGarment(id: string) {
    const next = garments.find((g) => g.id === id);
    if (!next) return;
    setGarmentId(id);
    if (!next.defaultColors.includes(color)) setColor(next.defaultColors[0]);
    const nextVersion = versionsOf(id)[0];
    setVersionId(nextVersion?.id ?? '');
    const nextSizes = nextVersion ? versionSizes(nextVersion) : [];
    if (!nextSizes.includes(size)) setSize(preferredSize(nextSizes));
    const validas = zonasDe(next, options).map((z) => z.id);
    const quedan = zones.filter((z) => validas.includes(z));
    setZones(quedan.length ? quedan : validas.slice(0, 1));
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
    if (adding) setView(PRENDAS[garment!.id]?.zonas.back[id] ? 'back' : 'front');
  }

  async function elegirDibujo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // así se puede volver a elegir el mismo archivo
    if (!file) return;
    setError('');
    setCargando(true);
    try {
      const { prepararDibujo } = await import('../../lib/armador/imagen');
      const nuevo = await prepararDibujo(file);
      setDibujo(nuevo);
      setSinFondo(true);
    } catch (err) {
      setError((err as Error).message === 'pesada'
        ? 'Esa imagen es muy pesada. Probá con una más liviana (por ejemplo, una captura).'
        : 'No pudimos abrir esa imagen. Probá con otra foto o una captura.');
    } finally {
      setCargando(false);
    }
  }

  // Con dibujo: se guarda la foto y aparece el cartel; WhatsApp se abre con el botón del cartel (cada toque abre una
  // sola cosa, así el navegador no bloquea la ventana). Sin dibujo: WhatsApp directo.
  function send() {
    if (!design) return;
    if (dibujoUrl && foto) {
      const a = document.createElement('a');
      a.href = foto;
      a.download = 'unicum-mi-prenda.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setCartel(true);
      return;
    }
    abrirWhatsapp(false);
  }

  function abrirWhatsapp(conFoto: boolean) {
    if (!design) return;
    setCartel(false);
    window.open(whatsappUrl(site.whatsapp, buildCustomMessage(design, options, site.whatsappGreeting, { conFoto })), '_blank', 'noopener');
    trackWhatsapp({ boton: 'Quiero mi diseño', seccion: 'armador', prenda: garment!.id });
  }

  let paso = 0;
  const num = () => `${++paso}.`;
  const talleUnico = sizes.length === 1;
  // Short, pantalón, gorra y almohadón no tienen espalda (bitácora 53): sin botón "Espalda" y siempre de frente.
  const tieneEspalda = Object.keys(PRENDAS[garment.id]?.zonas.back ?? {}).length > 0;
  const vista: Vista = tieneEspalda ? view : 'front';
  const mostrarAviso = dibujo ? (dibujo.resultado.quitado ? (sinFondo ? AVISO.quitado : '') : AVISO[dibujo.resultado.motivo]) : '';

  return (
    <div className="builder" data-builder>
      <div className="builder__preview">
        <Lienzo prenda={garment.id} prendaLabel={garment.label} color={colorOption} vista={vista} zonas={zones} zoneLabels={zoneLabels} dibujo={dibujoUrl} />
        {tieneEspalda && (
          <div className="builder__views" role="group" aria-label="Ver la prenda">
            <button type="button" aria-pressed={vista === 'front'} onClick={() => setView('front')}>Frente</button>
            <button type="button" aria-pressed={vista === 'back'} onClick={() => setView('back')}>Espalda</button>
          </div>
        )}

        <div className="armador__dibujo">
          {!dibujo ? (
            <>
              <label className="armador__subir">
                <input type="file" accept={ACEPTA} className="sr-only" onChange={elegirDibujo} disabled={cargando} />
                <span>{cargando ? 'Preparando tu dibujo…' : 'Poné tu dibujo'}</span>
              </label>
              <p className="armador__ayuda">Una foto, un logo o un dibujo. Lo ves puesto en la prenda.</p>
            </>
          ) : (
            <>
              {dibujo.sinFondo && (
                <label className="armador__check">
                  <input type="checkbox" checked={sinFondo} onChange={(e) => setSinFondo(e.target.checked)} />
                  <span>Sacar el fondo</span>
                </label>
              )}
              {mostrarAviso && <p className="armador__tranqui">{mostrarAviso}</p>}
              <div className="armador__acciones">
                <label className="armador__mini">
                  <input type="file" accept={ACEPTA} className="sr-only" onChange={elegirDibujo} disabled={cargando} />
                  <span>{cargando ? 'Preparando…' : 'Cambiar dibujo'}</span>
                </label>
                <button type="button" className="armador__mini" onClick={() => setDibujo(null)}>Sacar dibujo</button>
              </div>
            </>
          )}
          {error && <p className="builder__hint" role="alert">{error}</p>}
        </div>
      </div>

      <form className="builder__form" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <fieldset className="builder__group">
          <legend>{num()} Prenda</legend>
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
            <label className="builder__label" htmlFor="custom-version">{num()} Modelo</label>
            <select id="custom-version" className="builder__select" value={version.id} onChange={(e) => pickVersion(e.target.value)} data-version>
              {versions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </div>
        )}

        <fieldset className="builder__group">
          <legend>{num()} Color</legend>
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

        {!talleUnico && (
          <fieldset className="builder__group">
            <legend>{num()} Talle</legend>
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
        )}

        <fieldset className="builder__group">
          <legend>{num()} Dónde va tu dibujo</legend>
          <div className="builder__options">
            {zonasPrenda.map((z) => (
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
          <textarea value={notes} maxLength={MAX_NOTES} rows={3} placeholder="Ej: letras doradas, el dibujo va chiquito arriba…" onChange={(e) => setNotes(e.target.value)}></textarea>
        </label>

        <div className="builder__footer">
          <button type="submit" className="glow-btn builder__send" disabled={!design || (!!dibujoUrl && !foto && !fotoFallo)} {...glowHandlers}>
            <span>Quiero mi diseño</span>
          </button>
        </div>
        <p className="builder__note">
          {dibujo
            ? 'Al tocar el botón se guarda la foto de tu prenda y se abre WhatsApp. Mandanos esa foto por el chat.'
            : 'Te respondemos por WhatsApp. Ahí nos mandás tu dibujo o tu logo, como lo tengas.'}
        </p>
      </form>

      <dialog ref={cartelRef} className="armador__cartel" aria-labelledby="cartel-titulo" onClose={() => setCartel(false)}>
        {foto && <img src={foto} alt="Tu prenda armada" className="armador__cartel-foto" />}
        <h3 id="cartel-titulo">¡La foto de tu prenda ya está guardada!</h3>
        <p>La encontrás en la galería de tu celular (en la compu, en Descargas).</p>
        <p>Ahora abrimos WhatsApp: tocá el clip y mandanos esa foto.</p>
        <button type="button" className="glow-btn armador__cartel-ir" onClick={() => abrirWhatsapp(true)} autoFocus><span>Ir a WhatsApp</span></button>
        <button type="button" className="armador__mini" onClick={() => setCartel(false)}>Cerrar</button>
      </dialog>
    </div>
  );
}
