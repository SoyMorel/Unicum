# UNICUM — De tienda a página informativa: "Trabajos" (documento de diseño)

Fecha: 2026-12-11 · Rama: `feat/trabajos` · Estado: borrador para aprobación del dueño

> Este documento es la fuente de verdad de lo decidido. Si el contexto de la conversación se pierde, todo lo
> necesario para seguir está acá y en la bitácora `docs/trabajos/BITACORA.md` (cada cambio hecho, en orden).

## 1. Intención (el porqué)

UNICUM **deja de vender online**. El sitio pasa a ser **informativo**: una vidriera de todo lo que la marca hace,
para que quien entra **se anime a comprar o a consultar cómo armar su prenda**, y para **conseguir clientes nuevos**
(particulares y empresas).

La sección **Shop** se reemplaza por **Trabajos**: fotos de la marca, fotos de los trabajos y videos del proceso.
Tiene que ser **única**, algo que no se parezca a lo que se ve hoy en la web: pura animación al hacer scroll,
videos que avanzan con el scroll, estilo de las presentaciones de Apple.

Dos públicos:
- **La persona** que quiere su prenda (o algo armado por UNICUM).
- **La empresa** que necesita prendas u objetos para su equipo, marca o evento.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
- Página Trabajos en `/` con 6 capítulos (sección 5), toda animada con scroll.
- Cada llamado a la acción termina en **WhatsApp con mensaje ya escrito** según lo que la persona estaba mirando.
- Sacar carrito, productos y precios de **todo el sitio**.
- Agregar un trabajo nuevo = agregar fotos/video + una entrada en un archivo de datos. Sin base de datos.

**No-objetivos (por ahora)**
- No se rediseñan Nosotros, Preguntas frecuentes ni Personalizá (solo se adapta Personalizá para que funcione sin carrito, ver 6.2).
- No se muestran precios en ningún lado.
- No hay panel de administración.
- No se publica: todo queda en local. Nada de deploy ni push hasta que el dueño lo pida.
- Las fotos/videos reales vienen al final; mientras tanto se usan imágenes de Unsplash como relleno.

**Anti-objetivos (sería un fracaso aunque "funcione")**
- Que se vea como una plantilla o como una página copiada de otra marca.
- Que la animación haga caer el puntaje de Lighthouse en celular por debajo de 90.
- Que en un celular barato o en iPhone el scroll se trabe o los videos salten.
- Que alguien termine la página sin un camino claro para escribir por WhatsApp.

## 3. Reglas de oro (restricciones duras)

1. **Seguridad**: sitio 100 % estático, sin base de datos, sin formularios que guarden datos, sin claves en el código.
   Links externos con `rel="noopener noreferrer"`. Los mensajes de WhatsApp se arman solo con texto propio del sitio
   (nada que escriba el visitante se inyecta en el HTML). Encabezados de seguridad al publicar (CSP, etc.) quedan
   anotados para cuando se configure el hosting.
2. **Escalabilidad**: contenido en archivos de datos validados con zod (content collections de Astro). Sumar un rubro,
   un trabajo destacado o una foto de galería no requiere tocar código.
3. **Rendimiento**: Lighthouse en celular **Performance ≥ 90** (objetivo 95+), Accesibilidad ≥ 95, Buenas prácticas
   ≥ 95, SEO 100. Se mide en cada etapa, en modo celular, sobre `npm run build && npm run preview`.

Se mantienen la paleta y el estilo actuales (tokens en `web/src/styles/tokens.css`: fondo `#050505`, violeta
`#3d0066`, azul `#0022ff`, magenta `#ff0066`, degradé de marca `--grad-brand`, estética glass), y las fuentes
(Bebas Neue, Artifika, Cinzel, Roboto).

## 4. Enfoques considerados (cómo se hace el video con scroll)

| Enfoque | Qué es | A favor | En contra |
|---|---|---|---|
| A. Secuencia de fotos | El video se corta en 100–150 cuadros y se dibujan en un `<canvas>` según el scroll (técnica Apple). | El efecto más suave, igual en todos los dispositivos. | Varios MB por escena; usado en toda la página hunde el puntaje. |
| B. `<video>` que avanza con el scroll | Se cambia `currentTime` del video según el scroll. | Archivos livianos. | En iPhone y celulares baratos se traba a saltos. |
| **C. Mezcla (ELEGIDO por el dueño)** | Secuencia de fotos solo en **Apertura** y **Proceso**; en el resto, videos cortos que se reproducen solos (sin sonido, en bucle) al entrar en pantalla, más transformaciones con GSAP ScrollTrigger. | Se siente igual de "wow" con un peso controlado; puntaje alto posible. | Los 2 videos estrella requieren preparación cuidadosa (cuadros, compresión, dos tamaños). |

## 5. La página Trabajos (`/`) — 6 capítulos (aprobados por el dueño)

```
1. APERTURA     Logo UNICUM grande que se "imprime" sobre una prenda al bajar   [secuencia de fotos]
2. EL PROCESO   Video que avanza con el scroll: diseño → prensa → prenda lista  [secuencia de fotos]
3. QUÉ HACEMOS  Remeras · Gorras · Chombas · Empresas · Almohadones · Banderas
                cada rubro entra con su animación + texto corto + "Consultá"
4. DESTACADOS   Los trabajos más importantes y distintos, uno por pantalla
5. GALERÍA      Mosaico en movimiento con todo lo demás (fotos y videos)
6. CIERRE       "Armá la tuya" → WhatsApp  /  "¿Sos empresa?" → WhatsApp
```

Decisiones del dueño:
- Todo en **una sola página larga**. Si el peso no permite el puntaje, el capítulo 3 (rubros) pasa a una página aparte.
- **Sin precios.**
- Contenido: fotos de la marca, fotos de trabajos, videos del proceso. "TODO".
- Estilo propio, sin páginas de referencia.

Comportamiento por capítulo (propuesta de diseño, el detalle visual se define con maquetas antes de construir):
- **1. Apertura**: la sección queda fija en pantalla (pin) mientras el scroll avanza la secuencia. El primer cuadro es
  una imagen normal optimizada (es el LCP, se carga con prioridad); el resto de los cuadros se pide **después** del
  primer pintado. Título `h1` real en HTML (no dentro del canvas) para SEO y accesibilidad.
- **2. Proceso**: pin + secuencia de cuadros, con 3 textos que aparecen en los momentos clave (diseño / prensa / lista).
- **3. Qué hacemos**: un bloque por rubro (lista en datos, ampliable): título, 1–2 líneas, foto o video corto, botón
  "Consultá" → WhatsApp "Hola Unicum! Quiero consultar por {rubro}". El rubro "Empresas" tiene su propio texto.
- **4. Destacados**: un trabajo por pantalla: foto/video grande, nombre, para quién, qué se hizo, botón "Quiero algo así"
  → WhatsApp "Hola Unicum! Vi el trabajo {nombre} y quiero algo así".
- **5. Galería**: mosaico con movimiento según el scroll (velocidades distintas por columna). Videos solo se
  reproducen mientras están visibles. Imágenes con carga diferida.
- **6. Cierre**: dos llamados grandes: particulares ("Armá la tuya") y empresas ("¿Sos empresa?"), cada uno con su
  mensaje de WhatsApp. El botón flotante de WhatsApp actual se mantiene en todo el sitio.

**Modo "reducir movimiento"** (`prefers-reduced-motion`): sin pin ni scrub; cada secuencia muestra un cuadro fijo;
videos sin reproducción automática; el contenido se lee completo. **Sin JavaScript**: todo el texto y las imágenes
principales se ven (las animaciones solo agregan).

## 6. Lo que se saca o cambia en el resto del sitio

### 6.1 Carrito y productos (se eliminan de todo el sitio)
- `BaseLayout.astro`: sacar `<Cart>` y `buildCartLookup`.
- Borrar: `components/cart/*`, `lib/cart/*`, `lib/cartLookup.ts`, `components/shop/*`, `lib/cardProduct.ts`,
  `lib/order/fromCart.ts`, `pages/p/[id].astro`, `content/products/*`, `content/editions/*`, `data/pricing.json`,
  `lib/pricing.ts`, `lib/stock.ts` y lo que solo usaban ellos (se confirma con búsqueda + `astro check` + build).
- Imágenes `assets/products/*`: se dejan de usar en la página; se conservan en el historial de git (y quedan
  disponibles como material de galería si el dueño lo decide).
- `lib/motion/setup.ts` y `ScrollStory.astro`: sacar las referencias a `cart-open`.
- Dependencias que queden sin uso (`nanostores`, `@nanostores/*`) se desinstalan si nada más las usa.
- Menú (`Nav.astro`): "Shop" pasa a "Trabajos" (`/`), con su ícono.
- Títulos/descripciones SEO: "UNICUM · Shop" → "UNICUM · Trabajos"; descripción por defecto deja de decir "edición limitada… shop".
- Datos estructurados: se quita `Product`/precios; queda `Organization` + `WebSite`.
- `llms.txt`, `pendientes.astro`, tests (Vitest/Playwright) que hablen del carrito o productos: se actualizan o borran.

### 6.2 Personalizá
- El armador queda igual, pero el botón final **manda el diseño directo a WhatsApp** (un mensaje por diseño) en vez
  de sumarlo al carrito. Se quita el texto "podés sumar varios diseños y productos del Shop".
- Se quita cualquier precio que muestre.

### 6.3 Links viejos
- `/p/*` (páginas de producto) → redirección **301 a `/`**, para no perder lo que Google ya guardó y para que los
  links "Ver foto" de mensajes viejos de WhatsApp no den error.

## 7. Datos (sin base de datos)

Nuevas content collections en `web/src/content/` (validadas con zod):
- `rubros/*.json`: `slug`, `nombre`, `texto`, `media` (foto o video), `orden`, `mensajeWhatsApp` (opcional).
- `destacados/*.json`: `slug`, `nombre`, `cliente` (opcional), `queHicimos`, `media[]`, `orden`.
- `galeria.json`: lista de `{ media, alt, tipo: foto|video }`.
- Textos fijos de la página en `web/src/data/pages/trabajos.json` (como las demás páginas).

Medios: fotos en `web/src/assets/trabajos/...` (Astro las optimiza a AVIF/WebP con tamaños responsivos). Videos y
secuencias de cuadros en `web/public/media/...` (ya comprimidos). Unsplash solo como relleno, descargados al repo
(nunca enlazados en vivo desde Unsplash).

## 8. Presupuesto de rendimiento (cómo se llega a ≥ 90 en celular)

- JS de la página Trabajos sin React: Astro + scripts propios + GSAP/ScrollTrigger/Lenis ya existentes. Objetivo
  < 90 KB de JS comprimido en la carga inicial.
- LCP: primer cuadro de la Apertura como `<img>` con `fetchpriority="high"`, AVIF, < 120 KB en celular.
- Secuencias: celular ~60 cuadros de ~720 px; escritorio ~120 cuadros de ~1280 px; formato WebP/AVIF; se cargan
  después del primer pintado y solo cuando la persona empieza a moverse (patrón `startOnEngage` ya existente).
- Videos cortos: MP4 H.264 + WebM, sin audio, `muted playsinline`, `preload="none"`, póster optimizado, se
  reproducen/pausan con IntersectionObserver.
- Solo se animan `transform` y `opacity` (sin animar tamaños ni posiciones que rompan el layout). CLS = 0.
- Medición: Lighthouse modo celular sobre el build, en cada etapa; los resultados se anotan en la bitácora.

## 9. Forma de trabajo

- Rama `feat/trabajos`. Commits locales; **no se hace push ni deploy** sin pedido del dueño.
- Cada cambio se anota en `docs/trabajos/BITACORA.md` con: fecha, qué se hizo, por qué, archivos tocados,
  decisiones tomadas y resultado de Lighthouse cuando corresponda. Detallado para retomar sin la conversación.
- Antes de construir cada capítulo se muestran maquetas para que el dueño elija el look.

## 9b. Decisiones tomadas por Claude tras la revisión (el dueño puede corregirlas)

- **Relleno para las secuencias (capítulos 1 y 2):** Unsplash solo tiene fotos fijas. Hasta tener los videos reales
  se usan videos de stock de uso libre (Pexels/Pixabay, licencia que permite uso sin atribución) de estampado/prensa
  de prendas, convertidos a cuadros con el mismo proceso que se usará con los reales. Así el puntaje medido es real.
  Si no aparece un clip adecuado, una secuencia generada con fotos fijas y transiciones, anotada como provisoria.
- **Personalizá sin precios:** las versiones (clásica, premium, niño, con cierre, oversize), sus nombres y grupos de
  talles se conservan, pero **sin precios**: se mudan de `data/pricing.json` a `data/options.json`. Se borra
  `lib/pricing.ts` y la lógica de precios. El selector de versión sigue igual.
- **Mensaje de Personalizá:** solo texto (prenda, versión, color, talle, zonas de estampa, notas) y al final el pedido
  de mandar el PNG por el chat, como hoy. Sin link de vista previa (haría falta guardar algo en un servidor). Se
  eliminan los links "Ver foto" a `/p/*` de `lib/order/buildMessage.ts`.
- **Maquetas:** primero una ronda de maquetas en el navegador (HTML estático) para el look general + Apertura;
  después, una maqueta por capítulo antes de construirlo. El plan se detiene a esperar la elección del dueño en cada una.
- **Si el puntaje no llega a 90:** primero se baja peso sin pérdida visible (menos cuadros, más compresión, galería
  con menos videos automáticos); si aun así no alcanza, "Qué hacemos" pasa a página aparte, como decidió el dueño.

## 9c. Preloader y fondo en Trabajos (decisión del dueño, 2026-12-11)

- En `/` (Trabajos) **la Apertura reemplaza al Preloader**: no se muestra la animación de carga del logo, para no
  repetir dos intros y no retrasar el LCP. En las demás páginas el Preloader sigue igual (incluida la lógica de
  `sessionStorage` `unicum:seen`).
- El fondo animado (`Background.astro`, WebGL) se mantiene en todas las páginas. Si la medición muestra que baja el
  puntaje en Trabajos, se le avisa al dueño antes de tocarlo.

## 10. Lo que queda a criterio del constructor

- Nombres exactos de componentes y archivos dentro de la estructura de arriba.
- Cantidad exacta de cuadros y calidad de compresión, mientras se cumpla el presupuesto de la sección 8.
- Dónde se configura la redirección 301 (`astro.config` redirects o `public/_redirects` de Netlify).
- Orden de las etapas, siempre que el sitio quede funcionando al terminar cada una.
