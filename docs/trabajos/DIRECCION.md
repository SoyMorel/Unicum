# Página Trabajos: dirección aprobada por el dueño

Este documento es la referencia de la página Trabajos. Lo que dice acá manda sobre las maquetas viejas y sobre los
capítulos 1 a 6 de la sección 5 del diseño (`docs/superpowers/specs/2026-12-11-trabajos-design.md`).

- **Fecha:** 2026-12-12.
- **Fuente:** el prototipo `/maquetas/prototipo` (`web/src/dev/maquetas/prototipo.astro`), aprobado con "Sí, seguí"
  después de las entradas 8 a 16 de la bitácora.

## Idea

**Una galería en movimiento.** Las fotos nunca ocupan toda la pantalla (pedido del dueño). Todo pasa con el scroll y
termina en WhatsApp. Usa el mismo estilo que el resto del sitio:
- menú lateral de vidrio;
- fondo de luces;
- cielo de partículas;
- fuentes Bebas Neue, Artifika y Roboto;
- `story__kicker` y `story__accent` (palabra en degradé).

## Las 4 partes de la página (en este orden)

### 1. Apertura

- "TODO LO QUE *ESTAMPAMOS*" con 8 fotos chicas que flotan desordenadas alrededor, inclinadas.
- Al bajar, la sección queda fija (140 % de pantalla). Las fotos se ordenan en una grilla de 4×2 (2×4 en celular), el
  título se va y aparece "NUESTROS TRABAJOS".
- **No hay pantalla de carga (preloader) en esta página:** la Apertura la reemplaza.

### 2. Qué hacemos ("Si se puede estampar, *lo hacemos*")

- La foto de cada rubro está hecha de partículas.
- **Un scroll = un rubro.** La foto se arma sola en un tiempo fijo, sin depender de que la persona siga bajando, y
  nunca se saltea un rubro.
- Formada, debajo de los puntos aparece la foto real.
- La "lupa" del mouse aparta los puntos y muestra la foto original.
- Mientras vuelan, se ve solo 1 de cada 14 puntos, así la nube no pesa más que el cielo.
- **A la izquierda:** número con contorno, nombre, texto y "Consultá por …", que abre WhatsApp con el mensaje armado.
  Debajo, la lista de rubros con el actual subrayado en magenta.
- **Composición:** texto y foto forman un bloque centrado con márgenes parejos (entrada 16). En celular, la foto va
  arriba y el texto abajo.

### 3. Galería ("Todo lo *demás*")

- 3 columnas (2 en celular) que suben a distinta velocidad.
- Mismo ancho máximo (1080 px) que el bloque de rubros.
- Usa las fotos de los trabajos destacados y de la galería.

### 4. Cierre ("¿Lo *armamos*?")

- "Armá la tuya" (persona) y "¿Sos empresa?" (empresa), cada uno a WhatsApp con su mensaje.
- El botón flotante de WhatsApp sigue en todo el sitio.

## Siempre

- **Con "reducir movimiento" o sin 3D:** nada se fija ni se anima. Los rubros quedan como una lista común con sus fotos
  reales, y todo se lee.
- **Sin JavaScript:** se ven todos los textos, las fotos y los botones de WhatsApp.
- **Lighthouse en celular:** Performance ≥ 90.
  - Lo pesado (cielo de partículas y fotos de puntos) se arma recién cuando la persona empieza a moverse.

## Qué quedó afuera de la página, por ahora (decisión de Claude, el dueño la puede cambiar)

- **"El proceso"** (video que avanza con el scroll) y **"Destacados"** (un trabajo por pantalla) no están en el
  prototipo aprobado.
- No se borran:
  - los datos (`destacados/*.json`, textos del proceso) y la secuencia `public/media/seq/proceso/` siguen en el
    proyecto;
  - las fotos de destacados ya se ven en la galería.
- Si el dueño los quiere, se suman como nuevas partes sin rehacer nada.
