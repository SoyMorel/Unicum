import { describe, it, expect } from 'vitest';
import { getTrabajos, parseTrabajos, type RawTrabajos } from '../../src/lib/trabajos/load';
import { consultaCierre, consultaDestacado, consultaRubro } from '../../src/lib/trabajos/whatsapp';
import { whatsappUrl } from '../../src/lib/order/whatsapp';

const foto = (src: string) => ({ type: 'image', src, alt: 'Foto' });
const video = { type: 'video', src: 'destacados/e.mp4', poster: 'e.jpg', alt: 'Video' };

function base(): RawTrabajos {
  return {
    page: getTrabajos().page,
    rubros: [
      { file: 'gorras.json', data: { slug: 'gorras', nombre: 'Gorras', texto: 't', media: foto('a.jpg'), orden: 2 } },
      { file: 'remeras.json', data: { slug: 'remeras', nombre: 'Remeras', texto: 't', media: foto('b.jpg'), orden: 1 } },
    ],
    destacados: [
      { file: 'uno.json', data: { slug: 'uno', nombre: 'Uno', queHicimos: 'q', media: [foto('c.jpg'), video], orden: 1 } },
    ],
    galeria: [foto('d.jpg')],
  };
}

function errorOf(fn: () => unknown): string {
  try { fn(); } catch (e) { return (e as Error).message; }
  return '';
}

describe('datos de la página Trabajos', () => {
  it('los 13 rubros reales cargan en orden', () => {
    expect(getTrabajos().rubros.map((r) => r.slug)).toEqual([
      'remeras', 'buzos', 'camperas', 'musculosas', 'chombas', 'shorts', 'pantalones', 'gorras',
      'almohadones', 'banderas', 'toallas', 'sabanas', 'empresas',
    ]);
  });

  // Toallas y sábanas todavía no tienen foto: el rubro se muestra igual (con su nombre en lugar de la foto).
  it('un rubro sin foto es válido', () => {
    const raw = base();
    raw.rubros[0].data = { slug: 'toallas', nombre: 'Toallas', texto: 't', orden: 2 };
    expect(parseTrabajos(raw).rubros.map((r) => r.media)).toEqual([expect.anything(), undefined]);
  });

  // Antes un campo mal escrito ("texo", "medai") se ignoraba sin aviso y el dato no aparecía en la página.
  it('un campo mal escrito frena la validación y dice cuál es', () => {
    const raw = base();
    raw.rubros[0].data = { ...(raw.rubros[0].data as object), medai: foto('x.jpg') };
    raw.destacados[0].data = { ...(raw.destacados[0].data as object), clinete: 'Club' };
    const message = errorOf(() => parseTrabajos(raw));
    expect(message).toContain('rubros/gorras.json');
    expect(message).toContain('medai');
    expect(message).toContain('destacados/uno.json');
    expect(message).toContain('clinete');
  });

  it('un texto de la página mal escrito también frena la validación', () => {
    const raw = base();
    raw.page = { ...(raw.page as object), apretura: {} };
    expect(errorOf(() => parseTrabajos(raw))).toContain('apretura');
  });

  it('ordena rubros y destacados por "orden"', () => {
    const t = parseTrabajos(base());
    expect(t.rubros.map((r) => r.slug)).toEqual(['remeras', 'gorras']);
  });

  it('un rubro sin nombre frena la validación y nombra el archivo', () => {
    const raw = base();
    raw.rubros[0].data = { slug: 'gorras', texto: 't', media: foto('a.jpg'), orden: 2 };
    const message = errorOf(() => parseTrabajos(raw));
    expect(message).toContain('Datos de Trabajos con errores');
    expect(message).toContain('rubros/gorras.json');
    expect(message).toContain('nombre');
  });

  it('una foto que no existe en src/assets/trabajos frena la validación', () => {
    const message = errorOf(() => parseTrabajos(base(), (p) => p !== 'c.jpg'));
    expect(message).toContain('destacados/uno.json');
    expect(message).toContain('"c.jpg"');
  });

  it('un video sin póster no es válido', () => {
    const raw = base();
    raw.galeria = [{ type: 'video', src: 'galeria/e.mp4', alt: 'Video' }];
    expect(errorOf(() => parseTrabajos(raw))).toContain('galeria.json');
  });

  // Revisión final (bitácora 21): datos que antes pasaban el build y no se veían en ningún lado.
  it('la galería solo acepta fotos: un video ahí frena la validación (antes desaparecía sin aviso)', () => {
    const raw = base();
    raw.galeria = [foto('d.jpg'), video];
    expect(errorOf(() => parseTrabajos(raw))).toContain('galeria.json');
  });

  it('un video que no existe en public/media frena la validación', () => {
    const message = errorOf(() => parseTrabajos(base(), () => true, (p) => p !== 'destacados/e.mp4'));
    expect(message).toContain('destacados/uno.json');
    expect(message).toContain('"destacados/e.mp4"');
    expect(message).toContain('public/media');
  });

  it('un destacado muestra hasta 2 fotos o videos: un tercero frena la validación', () => {
    const raw = base();
    raw.destacados[0].data = { ...(raw.destacados[0].data as object), media: [foto('c.jpg'), foto('d.jpg'), video] };
    expect(errorOf(() => parseTrabajos(raw))).toContain('destacados/uno.json');
  });

  it('dos rubros con el mismo slug no son válidos', () => {
    const raw = base();
    raw.rubros[1].data = { ...(raw.rubros[1].data as object), slug: 'gorras' };
    expect(errorOf(() => parseTrabajos(raw))).toContain('slug repetido "gorras"');
  });
});

describe('mensajes de WhatsApp de Trabajos', () => {
  it('cada botón tiene su mensaje ya escrito', () => {
    expect(consultaRubro('Gorras')).toBe('¡Hola Unicum! Quiero consultar por gorras');
    expect(consultaRubro('Empresas', '¡Hola Unicum! Somos una empresa')).toBe('¡Hola Unicum! Somos una empresa');
    expect(consultaDestacado('Banderas del club')).toBe('¡Hola Unicum! Vi el trabajo «Banderas del club» y quiero algo así');
    expect(consultaCierre('persona')).toBe('¡Hola Unicum! Quiero armar mi prenda');
    expect(consultaCierre('empresa')).toBe('¡Hola Unicum! Somos una empresa y queremos consultar por prendas u objetos con nuestra marca');
  });

  it('ñ, tildes, &, # y ? viajan bien codificados en el link', () => {
    const text = consultaDestacado('Ñandú & Cía #1?');
    const url = whatsappUrl('5491131514981', text);
    const query = url.split('?text=')[1];
    expect(query).not.toMatch(/[&#?]/);
    expect(decodeURIComponent(query)).toBe(text);
  });
});
