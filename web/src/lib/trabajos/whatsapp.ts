import site from '../../data/site.json';

// Mensajes ya escritos de cada botón de WhatsApp de la página Trabajos.
const hola = site.whatsappGreeting;

// mensaje: el texto propio del rubro, si lo tiene en sus datos.
export const consultaRubro = (nombre: string, mensaje?: string): string =>
  mensaje ?? `${hola} Quiero consultar por ${nombre.toLocaleLowerCase('es-AR')}`;

export const consultaDestacado = (nombre: string): string => `${hola} Vi el trabajo «${nombre}» y quiero algo así`;

export const consultaCierre = (tipo: 'persona' | 'empresa'): string =>
  tipo === 'persona'
    ? `${hola} Quiero armar mi prenda`
    : `${hola} Somos una empresa y queremos consultar por prendas u objetos con nuestra marca`;

// Cualquier texto propio del sitio, con el saludo adelante (finales de Destacados y Nosotros).
export const conSaludo = (texto: string): string => `${hola} ${texto}`;
