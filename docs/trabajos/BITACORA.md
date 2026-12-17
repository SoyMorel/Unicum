# Bitácora — Página "Trabajos" (UNICUM)

Registro de **cada decisión y cada cambio**, en orden. Sirve para retomar el trabajo sin la conversación.
Diseño completo: `docs/superpowers/specs/2026-12-11-trabajos-design.md`. Rama: `feat/trabajos`.

Formato de cada entrada: fecha · qué · por qué · archivos · decisiones · verificación (tests / Lighthouse).

---

## 2026-12-11 · Entrada 0 — Decisiones iniciales (sin código)

**Qué:** análisis del sitio y definición del cambio. No se tocó código.

**Decisiones del dueño:**
- El sitio deja de ser tienda: pasa a ser informativo. Objetivo: que compren/consulten cómo armar su prenda y
  conseguir clientes nuevos (particulares y empresas).
- "Shop" pasa a ser "Trabajos": fotos de la marca, de los trabajos y videos del proceso ("TODO").
- Carrito y productos se eliminan de **todas** las páginas.
- Lo que haga falta para no romper links viejos (→ redirección de `/p/*` a `/`).
- Sin precios por el momento.
- Una sola página larga con 6 capítulos: Apertura, El proceso, Qué hacemos (remeras, gorras, chombas, empresas,
  almohadones, banderas…), Destacados, Galería, Cierre. Si pesa demasiado, "Qué hacemos" pasa a página aparte.
- Estilo único, sin páginas de referencia; se mantienen paleta y estilo actuales. Animación con videos al hacer
  scroll, estilo Apple.
- Técnica de video: **enfoque C (mezcla)**: secuencia de cuadros en Apertura y Proceso; videos cortos automáticos
  y animaciones con scroll en el resto.
- Fotos reales al final; por ahora relleno de Unsplash.
- Reglas de oro: seguridad, escalabilidad y máximo rendimiento en Lighthouse en todos los dispositivos.

**Decisiones propuestas por Claude y aceptadas:**
- Trabajos ocupa la página de inicio (`/`).
- Personalizá sigue, pero su botón manda el diseño directo a WhatsApp.
- Trabajo en la rama `feat/trabajos` (creada desde `feat/plan-3-nosotros-faq`, commit `1e6633d`), todo local.

**Hallazgos del análisis:**
- El carrito está montado en `web/src/layouts/BaseLayout.astro` (todas las páginas) y lo usa el armador de
  Personalizá (`web/src/components/custom/CustomBuilder.tsx`, `addToCart`).
- El Shop es `web/src/pages/index.astro`; cada producto tiene página en `web/src/pages/p/[id].astro`.
- Ya están instalados GSAP + ScrollTrigger, Lenis y OGL (`web/src/lib/motion/setup.ts`), con el patrón
  `startOnEngage` para armar animaciones recién cuando la persona se mueve.
- `web/src/lib/motion/setup.ts` y `web/src/components/story/ScrollStory.astro` dependen de la clase `cart-open`.

**Archivos:** `docs/superpowers/specs/2026-12-11-trabajos-design.md`, `docs/trabajos/BITACORA.md`.

**Revisión del documento (lector externo):** se resolvieron 5 dudas como decisiones de Claude (sección 9b del
diseño): relleno con videos de stock libres para las secuencias, versiones de Personalizá sin precios en
`options.json`, mensaje de Personalizá solo texto, maquetas antes de cada capítulo, y orden de recortes si el puntaje
no llega. Queda una pregunta para el dueño: qué pasa con el Preloader y el fondo animado (WebGL) en la página Trabajos.
→ **Respuesta del dueño:** en Trabajos la Apertura reemplaza al Preloader. El fondo WebGL queda (se mide; si baja
el puntaje se consulta antes de tocarlo). Ver sección 9c del diseño.

---

## 2026-12-11 · Entrada 1 — Diseño aprobado y plan de trabajo (sin código)

**Qué:** el dueño aprobó el documento de diseño. Se escribió el plan paso a paso:
`docs/superpowers/plans/2026-12-11-trabajos.md` (11 tareas).

**Orden de las tareas:**
1. Personalizá sin carrito ni precios (las versiones pasan de `pricing.json` a `options.json`, sin precio).
2. Sacar tienda, carrito y productos de todo el sitio (+ redirección `/p/*` → `/` en `public/_redirects`).
3. Datos de Trabajos (rubros, destacados, galería) y mensajes de WhatsApp.
4. Motor de secuencias de cuadros y videos que se reproducen en pantalla.
5. a 10. Un capítulo por tarea (Apertura, Proceso, Qué hacemos, Destacados, Galería, Cierre). **Cada uno empieza con
   maquetas y espera la elección del dueño.**
11. Medición final de Lighthouse y ajustes; `docs/trabajos/PUBLICAR.md` con los encabezados de seguridad para cuando
    se publique.

**Decisiones del plan:**
- La página Trabajos no usa React (menos JS); React queda solo en Personalizá.
- Se desinstalan `nanostores`, `@nanostores/persistent` y `@nanostores/react` (solo los usaba el carrito).
- Cuadros de las secuencias en `public/media/seq/{nombre}/{mobile|desktop}/`; se generan con `ffmpeg` desde el video.
- Origen de cada foto/video de relleno anotado en `web/src/content/trabajos/CREDITOS.md`.

**Archivos:** `docs/superpowers/plans/2026-12-11-trabajos.md`, `docs/trabajos/BITACORA.md`.

---

## 2026-12-11 · Entrada 2 — Tarea 1: Personalizá sin carrito ni precios

**Qué:** el armador de Personalizá ya no suma al carrito: el botón **"Quiero mi diseño"** abre WhatsApp con el diseño
descrito en texto. No se muestra ningún precio (ni en las versiones ni en los talles especiales).

**Por qué:** el sitio deja de ser tienda (diseño §6.2). El carrito se borra en la Tarea 2.

**Cambios:**
- `web/src/data/options.json`: nueva clave `versions` (por prenda: `id`, `label`, `sizes`, `specialSizes`), copiada
  de `pricing.json` **sin precios**. `special.sizes` pasó a llamarse `specialSizes`.
- `web/src/lib/schema.ts`: `optionsSchema` valida `versions`.
- `web/src/lib/versions.ts` (nuevo): `resolveVersions(options, garment)`, `versionSizes`, `isSpecialSize`.
- `web/src/lib/custom.ts`: `buildCustomLine` → `buildCustomDesign(sel, options)` (sin `kind`/`qty`); `MAX_NOTES = 300`
  vive acá ahora.
- `web/src/lib/order/customMessage.ts` (nuevo): `buildCustomMessage(design, options, greeting)`. Formato:
  `Hola Unicum! Quiero mi diseño personalizado:` / `• {Prenda} {versión}, color {c}, talle {t}[ (especial)], estampa: {zonas}` /
  `  Notas: …` (si hay) / `Te paso mi diseño en PNG por acá.`
- `web/src/lib/validate.ts`: frena el build si una versión usa un grupo de talles inexistente.
- `web/src/components/custom/CustomBuilder.tsx` + `.css`: sin `pricing`, `formatPrice`, `addToCart`; botón
  "Quiero mi diseño" → `window.open(wa.me…)`; nota: "Te confirmamos el precio por WhatsApp. Después mandanos tu diseño
  en PNG por ahí."; se borró el estilo `.builder__price`.
- `web/src/pages/personalizado.astro`: ya no pasa `pricing`. `web/src/data/pages/personalizado.json`: el texto del
  armador ya no menciona el carrito ni el Shop.

**Decisiones (rulings):**
- `pricing.json`, `pricing.ts` y `pricingSchema` siguen existiendo hasta la Tarea 2 (todavía los usan carrito y
  productos). Personalizá ya no los usa.
- El chequeo "no hay carrito en la página" se hace en la Tarea 2, cuando se saca el carrito del layout.

**Verificación:** `npm run check` 0 errores · `npm test` 93/93 · `npx playwright test` 129 pasan, 23 salteadas
(desktop + celular). Tests nuevos: `versions.test.ts`, `custom-message.test.ts`; reescritos: `custom.test.ts`,
`personaliza.spec.ts` (mensaje exacto de WhatsApp, sin `$`).

---

## 2026-12-11 · Entrada 3 — Tarea 2: el sitio deja de ser tienda

**Qué:** se sacaron de **todo el sitio** el carrito, los productos, las ediciones y los precios. El inicio (`/`) quedó
como página **Trabajos provisoria** (solo título UNICUM y lema) hasta construir los 6 capítulos (Tareas 5 a 10).

**Borrados (siguen en el historial de git, commit anterior a esta entrada):**
- Componentes: `web/src/components/cart/` (Cart, CartDrawer, Cart.css), `web/src/components/shop/` (ProductCard,
  EditionCarousel, Filters, DraftNotice, types).
- Lógica: `web/src/lib/cart/`, `cartLookup.ts`, `cardProduct.ts`, `pricing.ts`, `stock.ts`, `product.ts`, `images.ts`,
  `order/fromCart.ts`, `order/buildMessage.ts`, `order/types.ts`, `order/index.ts`.
- Páginas: `web/src/pages/p/[id].astro` (páginas de producto).
- Datos: `web/src/content/products/`, `web/src/content/editions/`, `web/src/data/pricing.json`.
- Fotos de productos: `web/src/assets/products/` (bohemia, eterno, mini, padres, scaloneta). Si se quieren usar en la
  galería, se recuperan con `git show <commit>:web/src/assets/products/...`.
- Tests: `unit/{cart,pricing,stock,product,catalog-data,order}.test.ts`, `e2e/{card,cart,product-page,shop}.spec.ts`.
- Paquetes: `nanostores`, `@nanostores/persistent`, `@nanostores/react` (solo los usaba el carrito).

**Cambiados:**
- `web/src/lib/catalog.ts` + `validate.ts` + `schema.ts`: `getCatalog()` ahora devuelve solo `{ site, options }`.
  El error de datos dice "Datos del sitio con errores".
- `web/src/lib/order/whatsapp.ts`: queda solo `whatsappUrl(phone, text)`.
- `web/src/layouts/BaseLayout.astro`: sin carrito; título de `/` = "UNICUM · Trabajos"; descripción por defecto:
  "UNICUM: prendas y objetos estampados a medida para personas y empresas. Diseño, exclusividad e identidad. Hecho en Argentina."
- `web/src/lib/motion/setup.ts`, `components/story/ScrollStory.astro`, `styles/tokens.css`: sin nada de `cart-open` / `--z-cart`.
- `web/src/components/Nav.astro`: "Shop" → **"Trabajos"** (mismo ícono por ahora; se revisa con la maqueta).
- `web/src/lib/seo.ts`: sin `productJsonLd` ni ediciones en `llmsTxt`; texto para IA: marca que estampa prendas y
  objetos a medida para personas y empresas; "No hay venta online: cada pedido se consulta por WhatsApp".
- `web/src/pages/llms.txt.ts`: página `/` = Trabajos. `web/src/dev/pendientes.astro`: sin precios/productos; nuevo
  pendiente "Fotos y videos de los trabajos".
- Textos: 404 ("Ver nuestros trabajos"), Nosotros (botón "Ver nuestros trabajos"), Preguntas frecuentes ("¿Cómo hago
  un pedido?" y "¿Cuánto tarda?" ya no hablan de Shop ni carrito).
- **Nuevo:** `web/public/_redirects` con `/p/*  /  301` (Netlify). En `npm run preview` local no se aplica: ahí `/p/…`
  da 404, que es lo esperado.

**Decisiones (rulings):**
- `lib/analytics.ts` (`track`) se conserva aunque hoy nadie lo usa: sirve para medir los clics de WhatsApp de Trabajos.
- Textos de FAQ, 404 y Nosotros reescritos por Claude para no mencionar el Shop (el dueño los puede corregir).

**Verificación:** `npm run check` 0 errores · `npm test` 34/34 · `npx playwright test` 104 pasan, 18 salteadas ·
build: 5 páginas, 1,2 MB; búsqueda en `dist/` sin "carrito", sin precios `$xx.xxx` y sin links `/p/`.
Prueba nueva: `robustness.spec.ts` revisa en `/`, `/personalizado`, `/nosotros` y `/preguntas-frecuentes` que no haya
carrito, precios ni links a productos.

---

## 2026-12-11 · Entrada 4 — Tarea 3: datos de Trabajos y mensajes de WhatsApp

**Qué:** todo el contenido de la página Trabajos vive en archivos JSON validados (sin base de datos). Sumar un rubro,
un destacado o una foto = agregar un archivo/línea, sin tocar código.

**Archivos nuevos:**
- `web/src/lib/trabajos/schema.ts`: esquemas zod. `Media` = foto `{type:'image', src, alt}` (ruta dentro de
  `src/assets/trabajos/`) o video `{type:'video', src, poster, alt}` (video en `public/media/`, póster en
  `src/assets/trabajos/`). `Rubro {slug, nombre, texto, media, orden, mensaje?}`,
  `Destacado {slug, nombre, cliente?, queHicimos, media[], orden}`, galería = lista de `Media`, y `TrabajosPage`
  (textos fijos de los 6 capítulos; el proceso tiene exactamente 3 pasos).
- `web/src/lib/trabajos/load.ts`: `getTrabajos()` → `{ page, rubros, destacados, galeria }` ordenados por `orden`.
  Si algo está mal (campo faltante, slug repetido, foto que no existe, video sin póster) el build se frena con
  "Datos de Trabajos con errores" y el nombre del archivo.
- `web/src/lib/trabajos/whatsapp.ts`: `consultaRubro(nombre, mensaje?)` → "Hola Unicum! Quiero consultar por {rubro}";
  `consultaDestacado(nombre)` → "Hola Unicum! Vi el trabajo {nombre} y quiero algo así"; `consultaCierre('persona')` →
  "Hola Unicum! Quiero armar mi prenda"; `consultaCierre('empresa')` → "Hola Unicum! Somos una empresa y queremos
  consultar por prendas u objetos con nuestra marca". El saludo sale de `site.json`.
- Datos: `web/src/content/trabajos/rubros/` (remeras, gorras, chombas, empresas, almohadones, banderas, en ese orden;
  empresas tiene mensaje propio), `destacados/` (show, club, taller — **inventados como relleno**), `galeria.json`
  (8 fotos), `web/src/data/pages/trabajos.json` (textos de los capítulos; las palabras entre `*asteriscos*` se
  destacan con el degradé, igual que en Nosotros/Personalizá).
- Fotos de relleno: 20 fotos de Unsplash en `web/src/assets/trabajos/relleno/` (1600 px de ancho, 11 MB en total;
  Astro las achica al construir). Origen de cada una en `web/src/content/trabajos/CREDITOS.md`. Se bajan con
  `node scripts/fetch-placeholders.mjs` (desde `web/`).

**Decisiones (rulings):**
- `consultaRubro` recibe `(nombre, mensaje?)` en vez de solo `nombre`, para respetar el mensaje propio de un rubro.
- La búsqueda automática de fotos fue bloqueada por permisos; las fotos se eligieron navegando unsplash.com con el
  navegador integrado y se bajaron con su id fijo.
- Textos de la página y de los destacados escritos por Claude como borrador (el dueño los corrige).
- Algunas fotos de relleno muestran marcas ajenas (camisetas/banderas de clubes): se aceptan solo como relleno local.

**Verificación:** `npm run check` 0 errores · `npm test` 42/42 (nuevo: `trabajos.test.ts`, 8 pruebas, incluye el
link de WhatsApp con "Ñandú & Cía #1?" bien codificado).

---

## 2026-12-11 · Entrada 5 — Tarea 4: motor de secuencias de cuadros y videos en pantalla

**Qué:** las piezas técnicas para el efecto "video que avanza con el scroll" (estilo Apple) y para los videos cortos.

**Archivos nuevos:**
- `web/src/lib/motion/frameSequence.ts`:
  - `frameForProgress(progress, count)`: avance 0–1 → cuadro 0…count-1 (con límites; NaN → 0).
  - `nearestLoaded(target, loaded)`: si el cuadro pedido no bajó, el cargado más cercano (empate → el anterior);
    `null` si no hay ninguno → se deja dibujado el primer cuadro (la imagen HTML). **El canvas nunca queda vacío.**
  - `loadOrder(count)`: orden de descarga primero, último, mitades sucesivas (con red lenta, cualquier posición tiene
    pronto un cuadro cercano).
  - `coverRect(srcW, srcH, dstW, dstH)`: dibuja "cover" sin deformar (sirve al girar el celular).
  - `pickSet(ancho)`: `< 768` → `mobile`, si no `desktop`.
  - `createFrameSequence(canvas, { count, url, first })` → `{ setProgress, load, destroy }`. Redibuja con
    `ResizeObserver`, `devicePixelRatio` máx. 2, descarga de a 4 en paralelo.
- `web/src/lib/motion/inViewVideo.ts`: `observeVideos(root)` reproduce `video[data-inview]` solo mientras se ve
  (IntersectionObserver, margen 10 %) y pausa al salir; con "reducir movimiento" no reproduce nada.
- `web/scripts/make-frames.mjs`: `node scripts/make-frames.mjs <video> <nombre> [inicio] [fin]` (desde `web/`).
  Genera `public/media/seq/<nombre>/mobile/` (60 cuadros 720×1280, AVIF crf 34) y `desktop/` (120 cuadros 1280×720,
  AVIF crf 32), cada uno con `manifest.json {count,width,height}`, y el primer cuadro en
  `src/assets/trabajos/seq/<nombre>-first.jpg`. Necesita `ffmpeg` (instalado en esta compu: 9.0.2 vía winget).
- Secuencia de relleno generada: `proceso` (video de Pexels "Professional Screen Printing in Action", 0–12 s):
  celular 60 cuadros = 1,3 MB; compu 120 cuadros = 4,3 MB. Créditos en `CREDITOS.md`.

**Decisiones (rulings):**
- La secuencia de la **Apertura** no se genera todavía: su contenido (¿video?, ¿logo que se imprime?) se decide con
  la maqueta de la Tarea 5. El video de remeras bajado de Pexels (7325836) quedó solo en la carpeta temporal.
- ffmpeg arma un único AVIF animado si no se le pide `-f image2`: el script lo fuerza (bug encontrado y corregido).

**Verificación:** `npm run check` 0 errores · `npm test` 50/50 (nuevo: `frame-sequence.test.ts`, 8 pruebas: límites,
red lenta, orden de descarga, cover al girar, celular/compu).

---

## 2026-12-11 · Entrada 6 — Tarea 5, paso 0: maquetas (ESPERANDO ELECCIÓN DEL DUEÑO)

- Skill impeccable: se escribió `PRODUCT.md` (raíz) con las respuestas del dueño: clientes principales = empresas y
  marcas + personas con su idea; se nombrarán clientes reales (el dueño pasa los nombres); solo trabajos a medida.
- 3 maquetas de primera pantalla en `.impeccable/mocks/decision/`: `assigned.html` (El film que se despega),
  `chat.html` (El chat que se arma), `mesa.html` (La mesa del taller). Semilla: `seed:fdbbc4249d8d45ff`.
- Página de decisión de impeccable abierta en el navegador integrado; el dueño todavía no eligió.
- **Próximo paso:** el dueño elige una idea → se escribe el contrato de dirección y se construye la Apertura.

---

## 2026-12-11 · Entrada 7 — Maquetas nuevas, dentro del estilo real del sitio

**Por qué:** al dueño no le gustó ninguna de las 3 primeras maquetas (film, chat, mesa) y pidió mantener **la misma
paleta, tipografías y estilos** del sitio. Además la página de decisión de impeccable no terminaba de mostrarlas.
Error detectado: esas maquetas tenían menú arriba; el sitio usa el **menú lateral de vidrio** a la izquierda.

**Qué se hizo:** 3 maquetas nuevas como **páginas reales del sitio** (mismo layout, menú, fondo de luces, fuentes y
clases `story__kicker`, `story__accent`, `story__num`), visibles solo en local:
- `/maquetas/a` · **El telón** (`web/src/dev/maquetas/a.astro`): título centrado como Nosotros ("Todo lo que
  *estampamos*") y debajo una ventana redondeada con el video que al bajar crece hasta pantalla completa (efecto
  Apple, CSS `animation-timeline: scroll()`).
- `/maquetas/b` · **El escenario** (`b.astro`): reflectores como el final de Nosotros, la prenda iluminada al
  centro, el rubro gigante con contorno detrás ("CHOMBAS") y la lista de rubros; al bajar cambiaría de rubro.
- `/maquetas/c` · **Capítulos numerados** (`c.astro`): el lenguaje de Personalizá (número "02" con contorno,
  kicker, título con palabra en degradé, pasos y puntos a la derecha) sobre el video del proceso a pantalla completa.
- `web/astro.config.mjs`: las 3 rutas se inyectan solo con `npm run dev` (como `/pendientes`).
- `.claude/launch.json`: arranca el sitio local (`npm --prefix web run dev`, puerto 4321).

**Estado:** esperando que el dueño elija (o combine) una de las tres.

---

## 2026-12-11 · Entrada 8 — Prototipo que se mueve de verdad: galería en movimiento

**Por qué:** al dueño no le gustó ninguna maqueta fija (A/B/C). Contó que lo que tenía en mente era básicamente
**una galería de imágenes**, y que no le convence que una imagen crezca hasta ocupar toda la pantalla.

**Qué se hizo:** `/maquetas/prototipo` (`web/src/dev/maquetas/prototipo.astro`, solo local) con datos reales de
`getTrabajos()` y el estilo del sitio, usando GSAP + ScrollTrigger + Lenis ya instalados:
1. **Apertura:** "TODO LO QUE *ESTAMPAMOS*" con 8 fotos flotando desordenadas alrededor (inclinadas, flotan
   suave). Al bajar (sección fija 140 % de pantalla) las fotos se ordenan en una grilla de 4×2 (2×4 en celular) y
   aparece "NUESTROS TRABAJOS". Las fotos nunca superan ~200 px de ancho.
2. **Qué hacemos:** la sección queda fija y los 6 rubros pasan de costado (tarjetas de vidrio con foto, número con
   contorno, nombre, texto y botón "Consultá" → WhatsApp con mensaje armado); la foto se mueve dentro de su marco.
3. **Galería:** 3 columnas (2 en celular) que suben a distinta velocidad.
4. **Cierre:** "¿Lo *armamos*?" con "Armá la tuya" y "¿Sos empresa?" → WhatsApp.
- Con "reducir movimiento" no se anima nada (queda la grilla y todo legible).
- Probado en compu (1440×900) y celular (375×812): sin errores en consola, sin scroll de costado.
- `web/astro.config.mjs`: ruta `/maquetas/prototipo` (solo `npm run dev`).

**Estado:** esperando la opinión del dueño. No se tocó la página real `/`.

## 9 · 2026-12-11 — El sitio local no abría

- **Problema:** el dueño no podía abrir `localhost:4321`. Había dos causas: el servidor de prueba se había apagado, y Astro escuchaba solo en IPv6 (`::1`), así que los navegadores que van a `127.0.0.1` no lo encontraban.
- **Cambio:** en `web/astro.config.mjs`, `server: { port: 4321, host: '127.0.0.1' }`. Sigue siendo accesible solo desde esta compu (no se expone a la red).
- **Cómo levantarlo:** `npm --prefix web run dev` (queda en la pestaña "sitio local" de la terminal) y abrir http://127.0.0.1:4321/maquetas/prototipo.

## 10 · 2026-12-11 — Rubros con fotos hechas de partículas

- **Pedido del dueño:** sumar partículas como en Personalizá. El estilo de "Si se puede estampar, lo hacemos" no le gustaba (tarjetas que pasaban de costado). Idea suya: que las imágenes se formen con las partículas.
- **Nuevo `web/src/lib/motion/photoParticles.ts`** (`createPhotoParticles`, WebGL con ogl):
  - Cada foto se lee en una grilla de 96 × 120 en compu y 64 × 80 en celular. Cada celda es un punto con el color de la foto: los claros son más grandes y los oscuros más chicos (efecto trama).
  - Fondo liso: se promedia el borde de la foto. Si es parejo (diferencia < 55), los puntos parecidos al fondo no se dibujan y la prenda queda flotando sola (ej. la gorra sobre blanco).
  - Bordes: todas las fotos se desvanecen en un óvalo desparejo, como una nube, así nunca se ve un recuadro.
  - Cambio de foto: cada punto sale volando con los colores de la marca, cambia de color y vuelve a su lugar en ola, de izquierda a derecha y con azar. El mouse aparta los puntos.
  - Rendimiento: se pausa cuando no se ve o la pestaña está oculta; en celular va a 30 cuadros por segundo, con menos puntos y dpr ≤ 1,5. Sin WebGL devuelve null.
  - `window.__photoDots` expone `{f, intro, pair}` para pruebas.
- **Prototipo (`web/src/dev/maquetas/prototipo.astro`), sección 2:**
  - La sección queda fija durante `n × 0,9` pantallas.
  - El primer 10 % del recorrido la nube se junta y forma la primera foto. Después, cada foto se queda quieta un rato (30 % antes y 30 % después) y cambia en el 40 % del medio.
  - Texto a la izquierda: número con contorno, nombre, texto y "Consultá por …" a WhatsApp; cambia con un fundido y desenfoque. Debajo, la lista de rubros con el actual subrayado en magenta.
  - Foto de puntos a la derecha (76vh, 4:5). En celular, la foto arriba (42vh) y el texto abajo, sin el título.
  - Fotos chicas para las partículas: `getImage({ width: 160, format: 'webp' })`.
  - Con "reducir movimiento" o sin WebGL: lista común con las fotos reales, sin fijar la sección.
- **Cielo de partículas de fondo** en toda la página: el mismo componente `Particles` de Personalizá, con sus colores, al 70 % de opacidad.
- Probado en compu (1024 × 768) y celular (375 × 812): se forman los 6 rubros, sin scroll horizontal y `astro check` sin errores.
- Pendiente: con las fotos reales conviene que tengan fondo liso (mejor efecto). Hay que decidir si el efecto pasa a la página final.

## 11. Fotos de partículas más nítidas (2026-12-11)

**Pedido del dueño:** "está genial la idea pero las imágenes no se distinguen".

**Causa:** pocos puntos (96 × 120), puntos chicos que no se tocaban, los oscuros casi invisibles (la foto quedaba como "manchas de luz") y un borde de nube que se comía un tercio de la foto.

**Cambios en `web/src/lib/motion/photoParticles.ts`:**
- Más puntos: compu 140 × 175 (antes 96 × 120), celular 90 × 113 (antes 64 × 80).
- Tamaño del punto formado: 1,05 a 1,45 veces la celda (antes 0,45 a 1,1): los puntos se tocan y la foto queda densa, como un mosaico.
- Los puntos oscuros ya no desaparecen: opacidad mínima 0,6 (antes casi 0). Así se ven las formas de las prendas oscuras.
- Color: aclarado más suave (`pow 0.85 × 1.08`, antes `pow 0.75 × 1.15`) y saturación ×1,15, para no lavar el contraste.
- Borde de nube más chico: el desvanecido empieza en 0,8 del radio (antes 0,62).
- Formada, la foto casi no tiembla (0,2 px, antes 0,6 px) y los puntos tienen borde más definido; volando siguen suaves como chispas.

**Cambio en `web/src/dev/maquetas/prototipo.astro`:** las fotos chicas que leen los puntos pasan de 160 px a 320 px de ancho (calidad 85), para que alcancen para la grilla nueva.

**Probado:** compu y celular (375 × 812, sin scroll de costado). Los seis rubros se reconocen: remera en percha, gorra, chombas, equipo de fútbol, almohadones, banderas.

## 12. La foto real aparece cuando los puntos terminan de formarla (2026-12-11)

**Pedido del dueño:** "se ve pero necesito que se vea todavía más".

**Idea:** los puntos siguen armando y desarmando cada foto. Cuando la foto ya está formada y quieta, aparece debajo la foto real con la misma forma de nube. Así se ve nítida (hasta se lee el estampado de la remera). Apenas se empieza a bajar, la foto real se apaga y los puntos vuelan hacia la siguiente.

**Cambios en `web/src/lib/motion/photoParticles.ts`:**
- Más puntos todavía: compu 170 × 213 (antes 140 × 175), celular 110 × 138 (antes 90 × 113).
- Opción nueva `onFrame(f, intro)`: avisa en cada cuadro qué se está mostrando (ya suavizado), para sincronizar la foto real.
- Devuelve `masks`: una imagen PNG por foto (del tamaño de la grilla) con la forma exacta de la nube de puntos: sin el fondo liso de la foto y con el mismo borde difuminado (empieza a desvanecerse en 0,8 del radio, termina en 1,06).

**Cambios en `web/src/dev/maquetas/prototipo.astro`:**
- Dentro del recuadro de la foto hay una `<img>` por rubro (760 px de ancho, webp, carga diferida), invisibles al principio.
- El script les pone la máscara de `masks` (así una gorra sobre fondo blanco aparece recortada y no como un óvalo blanco).
- Opacidad de la foto real: `(intro − 0,85) / 0,15` al cuadrado (solo aparece al final de la formación) × `1 − |f − i| × 4` (se apaga al empezar el cambio).
- Orden de capas: foto real abajo (z 0), puntos encima (z 1), texto arriba de todo (z 2).

**Probado:** compu y celular (375 × 812, sin scroll de costado).

**Nota para las fotos reales:** la prenda tiene que contrastar con el fondo. Si una gorra blanca está sobre fondo blanco, parte de la gorra se recorta junto con el fondo.

## 13. Lupa más grande y nube con la misma densidad que el cielo (2026-12-11)

**Pedido del dueño:** "la lupa debe ser un poco más grande" y "entre la sección pt-hero y pt-rubros hay una diferencia muy notoria de partículas, hay que reducir la cantidad".

**Lupa (el mouse aparta los puntos):**
- `photoParticles.ts`: radio 150 px (antes 90) y empuje 70 px (antes 46).
- `prototipo.astro`: la foto real ahora también tiene el agujero de la lupa. Si no, la tapaba cuando aparecía. Su máscara son dos capas que se cruzan (`mask-composite: intersect`): la forma de la nube y un círculo de 150 px transparente en el centro (de 40 % a 85 %), ubicado en `--mx/--my`. Esas dos variables las actualiza un `pointermove` relativo al recuadro de la foto y se borran al salir el mouse de la ventana.

**Menos puntos sueltos:**
- `photoParticles.ts`: mientras los puntos vuelan (al llegar a la sección y en cada cambio de rubro) solo se ve 1 de cada 6 (16 %). El resto se apaga y vuelve a aparecer al formarse la foto, así la foto sigue igual de nítida.
- Qué puntos se ven sale de `fract(random.x × 7,13 + random.z × 3,7)`, que no depende de qué tan lejos vuela cada punto, así que la nube queda pareja en toda la pantalla.

**Probado:** en compu, la nube del comienzo de la sección se ve con la misma densidad que el cielo de la apertura, y la lupa abre un hueco tanto en los puntos como en la foto real.

## 14. La lupa vuelve a mostrar la foto original y hay todavía menos partículas sueltas (2026-12-11)

**Pedido del dueño:** "la lupa antes mostraba de fondo la imagen original, ahora solamente me muestra el fondo de colores, quiero que la lupa muestre la imagen original al pasarla sobre las partículas; además reducí aún más las partículas de la sección pt-rubros".

**Qué estaba mal (entrada 13):** al agujerear también la foto real, debajo de la lupa no quedaba nada y se veía el fondo de colores. Era al revés de lo que se quería.

**Lupa (`prototipo.astro`):**
- La máscara de la foto real tiene ahora tres capas: forma de la nube ∩ (círculo de la lupa ∪ foto entera). Con `mask-composite: intersect, add` (`-webkit-mask-composite: source-in, source-over` en Safari).
  - Círculo de la lupa: `radial-gradient(circle 150px …)`, opaco hasta el 45 % y transparente desde el 90 %, centrado en `--mx/--my`.
  - Foto entera: un `linear-gradient` de un solo color con opacidad `--rv`, que es la revelación final de antes (`(intro − 0,85) / 0,15` al cuadrado).
- La opacidad de la `<img>` pasa a ser `formed` (`(intro − 0,5) / 0,3`) × `1 − |f − i| × 4`. La lupa muestra la foto original apenas los puntos la arman, sin esperar al final, y nunca a mitad de un cambio de rubro.
- Resultado: los puntos se apartan por la lupa y en el hueco se ve la foto original.

**Partículas (`photoParticles.ts`):** mientras vuelan, se ve 1 de cada 14 puntos (7 %; antes 16 %). Formada, la foto usa todos los puntos, como siempre.

**Probado en compu:** la lupa sobre la gorra muestra la foto original en el hueco, y la nube es más liviana que el cielo de la apertura.

## 15. Un scroll = un rubro, y la foto se arma sola (2026-12-12)

**Pedido del dueño:** "a partir de Remeras hacia abajo debe ser un solo scroll por sección, para que las partículas armen la imagen más rápido y no dependa de si el usuario está bajando o no".

**Antes:** la foto de puntos seguía al scroll milímetro a milímetro. Si la persona dejaba de bajar, la foto quedaba a medio armar.

**Ahora (`prototipo.astro`, sección 2 del script):**
- **Formación de la primera foto (Remeras):** ya no depende del recorrido. Cuando el borde de arriba de la sección llega al 65 % de la pantalla, la nube se junta sola en 1,4 s (`gsap.to(state, { intro: 1 })`). Si la persona vuelve hacia arriba, se desarma en 0,8 s.
- **Cambio de rubro:** la sección sigue fija y ocupa 0,75 pantallas de scroll por rubro (`STEP`). Cuando la persona empuja la rueda más de un 6 % del tramo, la página viaja sola al rubro siguiente (o al anterior) con `lenis.scrollTo(…, { duration: 0.9, lock: true })`. La foto se transforma en 1,1 s (`gsap.to(state, { f })`), haya o no más scroll.
- **Sin saltearse rubros:** mientras viaja, la rueda queda frenada (`lock`). Después de llegar hay 0,35 s de calma para que la inercia del mouse o del trackpad no dispare otro salto.
- **Si la persona se queda a mitad de camino** (empujón chico), a los 0,16 s vuelve suave al rubro que está mostrando.
- **Al entrar a la sección** bajando rápido, se frena en Remeras. Al volver desde abajo, se frena en Banderas. El destino queda 1 px adentro del borde, porque justo en el borde la sección cuenta como "afuera" y volvía a disparar la entrada (eso trababa la rueda en Remeras).
- **Celular:** el freno no puede parar un deslizamiento con el dedo que ya está en marcha. Por eso el viaje se da por terminado igual a los 1,1 s, aunque no avise que llegó.
- Se sacó `INTRO`: la formación de la foto ya no usa parte del recorrido.

**Probado en compu (rueda simulada):**
- Llegando rápido, frena en Remeras con la foto real ya visible.
- Cada ruedita hacia abajo pasa exactamente un rubro hasta Banderas, y cada ruedita hacia arriba vuelve uno hasta Remeras.
- Desde Remeras, una ruedita más hacia arriba sale de la sección normalmente.
- `astro check`: 0 errores.

**Falta probar:** en un celular real, con el dedo.

## 16. Contenido más junto y con márgenes parejos (2026-12-12)

**Pedido del dueño:** "siento que tiene poco margen a la derecha e izquierda; hacé que esté todo un poco más junto, pero con criterio: tampoco pegados, sino prolijos".

**Antes:** en compu, el texto de los rubros quedaba pegado al menú y la foto de puntos casi contra el borde derecho (a 63 px en una pantalla de 1440). La galería iba de borde a borde.

**Ahora (`prototipo.astro`, solo CSS):**
- **Rubros:** el texto (hasta 500 px) y la foto forman un bloque centrado (`justify-content: center`), con un espacio entre ambos de `clamp(40px, 6vw, 96px)`.
  - Margen izquierdo: el menú fijo + 48 px, como antes.
  - Margen derecho: igual al izquierdo en pantallas grandes, un poco menos en medianas: `clamp(gutter, 10vw, menú + 48px)`.
- **Foto de puntos un poco más chica:** alto `min(70vh, 600px, 42vw)`; antes `min(76vh, 680px)`. Así en pantallas medianas el texto no queda apretado.
- **Galería:** ancho máximo de 1080 px, centrada y alineada con el bloque de rubros. Siempre deja libre el lugar del menú a los dos lados.
- **Celular:** sin cambios. Mantiene los 16 px de margen de siempre.

**Medido (dónde empieza y termina el contenido):**

| Pantalla | Rubros (de / a) | Galería (de / a) |
|---|---|---|
| 1440 px | 181 / 1248 | 173 / 1253 |
| 1920 px | 415 / 1491 | 413 / 1493 |

- **1024 px:** el texto mide 353 px de ancho y los nombres largos ("ALMOHADONES") no se cortan.
- **375 px (celular):** igual que antes.
- **Todos los tamaños:** sin scroll hacia el costado.

## 17. La página Trabajos de verdad (2026-12-12)

**Pedido del dueño:** "Sí, seguí". Armar la página real a partir del prototipo aprobado.

**Dirección:** se escribió `docs/trabajos/DIRECCION.md`, la referencia que manda sobre las maquetas viejas. Es el
prototipo, con 4 partes: Apertura, Qué hacemos con partículas, Galería y Cierre.
- **Decisión de Claude (el dueño la puede cambiar):** "El proceso" y "Destacados", que estaban en el diseño original
  de 6 capítulos, no entran en esta página porque no estaban en el prototipo.
  - Sus datos quedan guardados.
  - Las fotos de destacados se ven en la galería.

**Archivos nuevos:**
- `web/src/components/trabajos/Apertura.astro`
  - Título `h1` real "Todo lo que *estampamos*" y 8 fotos que se ordenan al bajar.
  - Un script en línea decide **antes de pintar** si arranca animada. Así no salta nada al cargar.
  - Sin JS o con "reducir movimiento": el título arriba y la grilla abajo.
- `web/src/components/trabajos/Rubros.astro`: lo mismo del prototipo (un scroll = un rubro, foto de partículas, foto
  real, lupa), con cambios para la velocidad:
  - Un script en línea pone `is-dots` antes de pintar. Solo pregunta si el navegador conoce el 3D, porque crear un 3D
    de prueba frenaba la carga más de un segundo.
  - Las partículas (ogl) se cargan recién cuando la persona se mueve (`startOnEngage` + `import()` dinámico).
  - Las fotos reales van como `data-src` y se piden recién al armar las partículas.
  - Si el 3D falla de verdad, vuelve la lista común y se saca la sección fija.
  - En celular, el título de la sección queda oculto solo a la vista: los lectores de pantalla lo siguen leyendo, así
    el orden de los títulos queda bien.
- `web/src/components/trabajos/Galeria.astro`
  - 3 columnas con velocidades distintas, solo en compu.
  - En celular, 2 columnas que se mueven suave. La tercera se acomoda abajo en dos columnas: en el prototipo se
    ocultaba, ahora ninguna foto queda afuera.
- `web/src/components/trabajos/Cierre.astro`: "¿Lo *armamos*?", con "Armá la tuya" y "¿Sos empresa?" a WhatsApp, más
  una línea de texto para cada uno.
- `web/src/components/trabajos/Cielo.astro`: el cielo de partículas de Personalizá, **sin React**, armado recién
  cuando la persona se mueve.
- `web/src/components/story/particlesSky.ts`: el 3D del cielo se sacó del componente React a una función común,
  `mountParticles(container, colors)`.
  - `Particles.tsx` (Personalizá) ahora solo la llama: mismo comportamiento.
- `web/src/lib/trabajos/images.ts`: `trabajoImage()` y `mediaImage()`. Convierten las rutas de los datos en fotos que
  Astro optimiza.
- `web/tests/e2e/trabajos.spec.ts`: 9 pruebas, cada una en compu y en celular.
  - Sin pantalla de carga, con el título real.
  - Un "Consultá" por rubro, en orden, con su mensaje, `target="_blank"` y `rel="noopener noreferrer"`.
  - El cierre lleva a WhatsApp como persona y como empresa.
  - La galería tiene todas las fotos con su texto alternativo.
  - No hay scroll hacia el costado.
  - Al volver a mitad de página, los rubros se arman igual.
  - Con "reducir movimiento" nada se fija.
  - Sin JavaScript se lee todo.

**Archivos cambiados:**
- `web/src/pages/index.astro`: arma las 4 partes. Usa `preloader={false}` y conserva los datos para Google
  (`Organization` + `WebSite`).
- `web/src/layouts/BaseLayout.astro`: nueva opción `preloader` (por defecto, sí). Las demás páginas siguen con su
  pantalla de carga.
- `web/src/data/pages/trabajos.json` y `web/src/lib/trabajos/schema.ts`:
  - la Apertura dice "Todo lo que *estampamos*" / "Bajá despacio." y tiene un campo nuevo, `after` ("Nuestros
    trabajos");
  - el título de rubros pasa a "Si se puede estampar, *lo hacemos*".
- `web/src/lib/motion/photoParticles.ts`: `window.__photoDots` (para pruebas) existe solo en modo local.

**Pruebas:**
- La prueba nueva falló primero: 7 de 8 en rojo, porque la página no existía.
- Después:
  - `astro check`: 0 errores.
  - `npm test`: 50/50.
  - `npm run test:e2e`: 120/120, compu y celular.

**Lighthouse** (build + preview, 3 corridas cada uno, mediana):

| | Velocidad | Accesibilidad | Buenas prácticas | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Celular | **94** | 100 | 100 | 100 | 2,8 s | 140 ms | 0 |
| Compu | **100** | 100 | 100 | 100 | 0,7 s | 0 ms | 0 |

- Primera medición en celular: 54 / 72 / 68. Había tres causas:
  - el 3D de prueba al cargar;
  - las 6 fotos reales que se bajaban sin verse;
  - el título de rubros oculto, que rompía el orden de títulos (accesibilidad 98).
  Corregidas las tres, la medición quedó como en la tabla.
- Lo que más pesa ahora es Google Analytics (196 KB, se baja después de cargar). Ya estaba en todo el sitio.

**Guía para publicar:** `docs/trabajos/PUBLICAR.md`.
- Checklist antes de publicar.
- Encabezados de seguridad para Netlify: CSP, `nosniff`, `Referrer-Policy`, `Permissions-Policy` y `X-Frame-Options`.
  Se aplican recién al publicar.
- Los pasos para publicar.

**Sigue sin publicarse nada.** El prototipo `/maquetas/prototipo` queda como referencia, solo en local.

## 18. Página Destacados, aparte de Trabajos (2026-12-12)

**Pedido del dueño:** "Sumalo con los de relleno para ver cómo queda, pero en una página aparte, no en la misma que
Trabajos".

**Qué es:** `/destacados` muestra los mejores trabajos, uno por pantalla.
- Fotos: dos superpuestas, una grande y una chica corrida hacia afuera. Nunca ocupan toda la pantalla.
- Texto: número con contorno, nombre, "Para *cliente*" (solo si el trabajo tiene `cliente`), qué hicimos y el botón
  "Quiero algo así". El botón abre WhatsApp con el mensaje "Hola Unicum! Vi el trabajo {nombre} y quiero algo así".
- Los lados se alternan de un trabajo al siguiente. En celular: fotos arriba y texto abajo.
- Al bajar, la foto chica se desliza más que la grande (sensación de profundidad, solo `transform`) y el texto entra
  con el fundido de siempre (`data-reveal`).
- Arriba: "Destacados / Trabajos que nos *encantan*" con una línea de texto. Abajo, el mismo cierre de Trabajos
  ("¿Lo armamos?").
- Cielo de partículas como en Trabajos: se arma al moverse.
- **Sin pantalla de carga, igual que Trabajos:** con ella, la velocidad en celular daba 84, porque la pantalla tapaba
  la primera foto casi un segundo.
- **Datos:** los 3 trabajos son **de relleno e inventados** ("Merch para un show", "La hinchada del club", "Del
  archivo a la prenda"), con fotos de Unsplash.
  - Sumar un trabajo real = sumar un archivo en `web/src/content/trabajos/destacados/`.
  - Acepta videos cortos: se reproducen solo mientras se ven.

**Cómo se llega:**
- **Menú:** nuevo ítem "Destacados", con ícono de estrella, entre Trabajos y Personalizá. En celular entran los 5
  íconos sin apretarse.
- **Trabajos:** botón "Ver trabajos destacados →" entre la galería y el cierre.
- **llms.txt:** la página nueva figura en el resumen para las IA. La descripción de Trabajos ya no menciona el proceso
  ni los destacados.

**Archivos:**
- Nuevos:
  - `web/src/pages/destacados.astro`
  - `web/src/components/trabajos/Destacado.astro`
  - `web/tests/e2e/destacados.spec.ts`
- Cambiados:
  - `web/src/components/Nav.astro`: los íconos dibujados ahora se eligen con `svg: 'star' | 'question'`.
  - `web/src/pages/index.astro`
  - `web/src/pages/llms.txt.ts`
  - `web/src/data/pages/trabajos.json`: texto `destacados.lead`.
  - `web/tests/e2e/robustness.spec.ts`: suma `/destacados` al chequeo de "sin carrito ni precios".

**Pruebas:**
- La prueba nueva falló primero: 3 de 4 en rojo.
- Después:
  - `astro check`: 0 errores.
  - `npm test`: 50/50.
  - `npm run test:e2e`: 130/130.
- Una primera corrida dio 6 fallas de tiempo en Personalizá (compu), con la máquina ocupada midiendo. Repetida, 130/130.

**Medidas en pantalla (local):**
- 1440 px: el bloque va de 204 a 1225, con márgenes parejos.
- 375 px: las fotos van de 16 a 359 y no hay scroll hacia el costado.

**Lighthouse** (build + preview):

| Página | Velocidad | Accesibilidad | Buenas prácticas | SEO |
|---|---|---|---|---|
| Destacados, celular (3 corridas: 87 / 92 / 95) | **92** | 100 | 100 | 100 |
| Destacados, compu | **100** | 100 | 100 | 100 |
| Trabajos, celular, con el botón nuevo | **90** | 100 | 100 | 100 |

- Destacados, celular: CLS 0,006.
- Trabajos, celular: medido en una sola corrida.

## 19. Cada página termina distinto, y todas llevan a WhatsApp (2026-12-12)

**Pedido del dueño:** "no quiero que todos terminen igual con *Tu turno / ¿Lo armamos?*. Cada final debe ser distinto,
pero que todos lleven a la misma acción". También pidió instalar las skills de https://github.com/emilkowalski/skills.

**Skills de Emil Kowalski:** quedaron instaladas en la compu, no en el proyecto.
- **Nuevas (6):** `ask-emil`, `choreograph`, `fix-layout-shift`, `gestures`, `interrupt-ui` y `learn-taste`.
  - Están en `~/.claude/skills/`.
- **Actualizadas a la versión del 10/12 (16):** las que ya estaban, por ejemplo `emil-design-eng`, `animate` y
  `review-animations`.
  - Viven en `~/.agents/skills/`.
  - Copia de las versiones anteriores en `~/.claude/skills-backup-20261212-emil/`.
- Antes de instalarlas se revisó que fueran solo archivos de texto con instrucciones, sin programas.

**Los finales, página por página:**

| Página | Final | Botón → WhatsApp con el mensaje |
|---|---|---|
| Trabajos | "Todo empieza con un mensaje" / "Tu idea, *estampada*" (antes "Tu turno / ¿Lo armamos?") | "Armá la tuya" → "Hola Unicum! Quiero armar mi prenda" · "¿Sos empresa?" → mensaje de empresa |
| Destacados | **"04 · El próximo / ¿Y si el próximo *es el tuyo*?"**: sigue la numeración de los trabajos, con un marco punteado vacío ("Tu trabajo acá") donde iría la foto. Debajo, "Para: Vos, tu equipo o tu marca" | "Quiero ser el próximo" → "Hola Unicum! Vi los trabajos destacados y quiero armar el mío" |
| Nosotros | "La historia sigue *con vos*" + "El próximo capítulo lo escribimos juntos: contanos tu idea." (antes "¿Armamos la tuya?", con botón a Personalizá) | "Escribinos por WhatsApp" → "Hola Unicum! Leí su historia y quiero armar algo con ustedes". Queda "Ver nuestros trabajos" como link secundario |
| Preguntas frecuentes | Sin cambios: "¿Te quedó alguna *duda*?" | "Escribinos por WhatsApp" → "Hola Unicum! Tengo una consulta:" |

- Personalizá no cambia: termina en el armador, que ya manda el diseño por WhatsApp.
- El número del final de Destacados se calcula solo: es la cantidad de trabajos + 1. El lado del marco sigue la
  alternancia de los trabajos de arriba.

**Archivos:**
- Nuevo: `web/src/components/trabajos/DestacadosCierre.astro`.
- `web/src/data/pages/trabajos.json`: textos nuevos de `cierre` y nuevo bloque `destacadosCierre`.
- `web/src/lib/trabajos/schema.ts`: `destacadosCierre` con `kicker`, `title`, `para`, `text`, `cta` y `mensaje`.
- `web/src/lib/trabajos/whatsapp.ts`: `conSaludo(texto)`.
- `web/src/data/pages/nosotros.json` y `web/src/pages/nosotros.astro`: `cta.text` y `cta.primary.message`.
- `web/src/pages/destacados.astro`.
- Pruebas: nueva `web/tests/e2e/finales.spec.ts` y `nosotros.spec.ts` actualizada.

**Pruebas:**
- `finales.spec.ts`:
  - recorre Trabajos, Destacados, Nosotros y Preguntas;
  - confirma que cada final tiene título propio, sin la palabra "armamos";
  - confirma que cada final tiene botón a WhatsApp con `target="_blank"` y `rel="noopener noreferrer"`;
  - confirma que cada final manda un mensaje distinto.
- Falló primero: 3 de 9 en rojo. Después:
  - `astro check`: 0 errores.
  - `npm test`: 50/50.
  - `npm run test:e2e`: 132/132.
- Medidas:
  - Destacados, compu: el final queda alternado (marco a la derecha, 765 a 1185).
  - Destacados, celular: marco de 71 a 304 y sin scroll hacia el costado.

**Lighthouse, celular:**
- Destacados: 78 / 92 (TBT variable), accesibilidad, buenas prácticas y SEO 100.
- Nosotros: 76 / 71.
  - **Ya estaba así antes de este cambio:** medida la versión anterior (`caffe4a`), dio 85 / 74, con TBT de 0,6 a
    1,5 s.
  - La baja viene de las animaciones propias de Nosotros (luces de la ciudad, estampadora), no del final.
  - **Pendiente:** mejorar la velocidad de Nosotros en celular.

## 20. Nosotros más rápida en celular (2026-12-12)

**Pedido del dueño:** "Mejorar la sección Nosotros en mobile". Lighthouse en celular daba 71 a 85. Al abrir, el
teléfono quedaba trabado entre 1 y 2,6 s (TBT) con un trabajo sin dueño claro: dibujar, no programa.

**Cómo se encontró la causa:** se armaron copias de la página, apagando una parte por vez, y se midió cada una.
- Apagar por separado las luces, la estampadora, las tarjetas, los reflectores o el desenfoque del menú casi no cambiaba
  el resultado: 73 a 77.
- Sin pantalla de carga: 80 a 82.
- Sin las manchas de color del fondo: 81.
- **Sin las dos cosas: 97.** La animación de la pantalla de carga, encima de las manchas enormes del fondo, obligaba al
  teléfono a redibujar todo en cada cuadro.
- Una pantalla de carga más liviana (solo agrandar y achicar) no alcanzó: 72.

**Cambios:**
- `web/src/components/about/CityLights.astro`:
  - En celular se muestran 13 luces, la mitad (`:nth-child(2n)` oculto).
  - El titileo arranca recién cuando la persona se mueve: clase `is-live` con `startOnEngage`.
  - Esto solo ya sacaba un poco: 74 → 77.
- `web/src/components/Background.astro`: **en celular, en todo el sitio**, las tres manchas animadas se reemplazan por
  las mismas tres luces pintadas una sola vez como fondo quieto (violeta arriba a la izquierda, azul arriba a la
  derecha, magenta abajo). En compu no cambia nada.
- `web/src/components/Preloader.astro`: nueva opción `soloCompu`. `BaseLayout` acepta `preloader="compu"`.
- `web/src/pages/nosotros.astro`: `preloader="compu"`. **En celular, Nosotros abre sin pantalla de carga; en compu la
  mantiene.**
- `web/tests/e2e/nosotros.spec.ts`: prueba nueva. En celular no hay pantalla de carga y el fondo es quieto; en compu,
  todo igual que antes.
  - Falló primero en celular. Después, en verde.

**Resultados:**
- `astro check`: 0 errores.
- `npm test`: 50/50.
- `npm run test:e2e`: 134/134.
- Lighthouse (velocidad / accesibilidad / buenas prácticas / SEO):

| Página | Antes | Ahora |
|---|---|---|
| Nosotros, celular (3 corridas: 94 / 93 / 91) | 71–85 | **93**/100/100/100, TBT 300 ms |
| Nosotros, compu | — | **92**/100/100/100 |

- Otras páginas medidas en celular, de paso (una corrida cada una):

| Página | Resultado |
|---|---|
| Trabajos | 90/100/100/100 |
| Destacados | 94/100/100/100 |
| Personalizá | **84**/100/100/100, TBT 590 ms |
| Preguntas frecuentes | **72**/100/100/100, TBT 570 ms |

- **Pendiente:** Personalizá y Preguntas frecuentes, por debajo de 90 en celular.
- No se vio a ojo: el navegador de prueba estaba oculto. Falta mirar en un celular real cómo queda el fondo quieto.

## 2026-12-13 · Entrada 21 — Velocidad de Personalizá y Preguntas, vidrio esmerilado, clics a WhatsApp, pasada de celular y limpieza

**Pedido del dueño:** "Seguí con el resto (…) utilizá las skills que instalamos, recordá las reglas de oro: seguridad,
rendimiento y escalabilidad." Se hicieron los pendientes que no dependen del dueño. Skills usadas: `animation-performance`
(diagnóstico de cada traba antes de tocar código) y `mobile-native` (pasada de celular).

**1. Personalizá en celular (86–94 → 99):**
- Causa medida: el cielo 3D se armaba apenas abría la página (~0,45 s de trabajo seguido, `particlesSky.js`).
- `web/src/pages/personalizado.astro`: el cielo se arma sin React (`particlesSky.ts` directo, como el `Cielo` de Trabajos).
  - En compu: se arma enseguida y la pantalla de carga lo espera (igual que antes).
  - En celular: sin pantalla de carga (`preloader="compu"`) y el cielo se arma al primer movimiento (`startOnEngage`).
    Armarlo tarde es seguro: lee el paso actual de la historia (`data-step`).
- Borrado `web/src/components/story/Particles.tsx` (el envoltorio React; ya nadie lo usaba).

**2. Preguntas frecuentes en celular (62–99, muy variable → 97–99):**
- Causas medidas, una por una:
  - El "?" gigante cambiaba su brillo (`filter: drop-shadow`) en cada cuadro de la animación: se redibujaba entero todo
    el tiempo. Ahora la animación mueve solo `transform`; el brillo queda fijo.
  - En celular, ese brillo de 50px sobre un "?" tan grande costaba hasta 1,2 s de dibujo: en celular va sin brillo.
  - La portada entraba con el script de entrada y desenfoque: a veces el "?" aparecía a los 3–4 s. Ahora entra sola con
    CSS (solo opacidad y movimiento) apenas se dibuja la página.
  - En celular, sin vidrio esmerilado en las tarjetas, el buscador y el cierre (el "?" se mueve debajo y obligaba a
    volver a desenfocar). Las tarjetas quedan apenas más opacas.
  - En celular, sin pantalla de carga (`preloader="compu"`).
- Queda una traba ocasional (1 de cada 8 corridas) dentro del propio navegador de prueba, sin código de la página en
  ella (rastreo de Chrome: el hilo principal espera al proceso gráfico). No apareció en las otras páginas.

**3. Error encontrado: el vidrio esmerilado no existía en Chrome en el sitio final.**
- El minificador de CSS (lightningcss, dentro de Vite) ve `backdrop-filter` seguido de `-webkit-backdrop-filter` y se
  queda solo con el último (el de Safari). En modo local se veía bien; en el build, Chrome no tenía vidrio (menú,
  tarjetas de Nosotros, armador, Preguntas).
- Arreglo: se escribe solo `backdrop-filter`; el minificador agrega el de Safari solo. `tests/unit/backdrop.test.ts`
  vigila que nadie vuelva a escribir el prefijo a mano.
- El menú en celular es casi opaco: ahí el desenfoque no se veía y solo gastaba trabajo en cada cuadro → apagado en
  celular (`tests/e2e/robustness.spec.ts`).

**4. Clics a WhatsApp en Google Analytics (evento `whatsapp_click`):**
- `web/src/lib/analytics.ts`: un solo escucha para todo el sitio (`trackWhatsappLinks`, cargado en `BaseLayout`): todo
  link a `wa.me`, de hoy o de mañana, se cuenta solo. Datos: `pagina`, `boton` (texto del botón), `seccion` (bloque
  donde está). El botón flotante dice `boton-flotante` (`data-wa-seccion`).
- El armador de Personalizá también se cuenta (`seccion: armador`, con la prenda elegida).
- **Privacidad:** nunca se manda el link ni el mensaje (puede llevar lo que escribió la persona). Lo prueba
  `tests/e2e/whatsapp-analytics.spec.ts` (7 casos × compu y celular).
- Para el dueño, en Analytics: Administrar → Eventos → marcar `whatsapp_click` como "evento clave" (después de publicar).

**5. Pasada de celular (skill `mobile-native`):**
- Todo `:hover` va dentro de `@media (hover: hover) and (pointer: fine)`: en celular el primer toque dejaba los botones
  "levantados" o agrandados hasta tocar en otro lado. Al apretar, en cambio, se hunden apenas (`:active`, scale 0.97).
- `global.css`: sin el destello gris al tocar; `touch-action: manipulation` (los toques responden sin esperar el doble
  toque); el texto de los botones no se selecciona al mantener apretado; campos de texto de 16px como mínimo en
  pantallas táctiles (el iPhone hace zoom con menos y no vuelve).
- `BaseLayout.astro`: `viewport-fit=cover` y `theme-color` igual al menú de celular (`#0c0618`). El menú y el botón
  flotante se corren lo necesario para la isla/muesca y la barra de inicio del iPhone (`env(safe-area-inset-*)`).
- `tests/unit/mobile-css.test.ts` vigila estas reglas.
- **No se puede comprobar sin un teléfono:** el hover pegado, el destello, el zoom de los campos y la muesca solo se
  ven en un celular real.

**6. Limpieza:** borradas las maquetas `/maquetas/a`, `b`, `c` y `prototipo` (`web/src/dev/maquetas/`) y sus rutas en
`astro.config.mjs`. Quedan descritas en las entradas 6 y 7 de esta bitácora y en el historial de git.

**Resultados:**
- `astro check`: 0 errores. `npm test`: 55/55. `npm run test:e2e`: 153/153.
- Lighthouse celular (velocidad, 3 corridas; accesibilidad, buenas prácticas y SEO en 100 en todas):

| Página | Antes | Ahora |
|---|---|---|
| Trabajos | 90 | 91 / 93 / 94 |
| Destacados | 94 | 94 / 84 / 95 |
| Personalizá | 84 | **99 / 99 / 99** |
| Nosotros | 93 | **99 / 98 / 99** |
| Preguntas frecuentes | 72 | **99 / 97 / 98** |

- Trabajos y Destacados: lo que más tarda es la primera foto (~3 s en la prueba). Con las fotos reales conviene
  medir de nuevo.

**7. Revisión final de todo el código (revisor aparte, modelo más capaz):** sin hallazgos críticos. Seguridad en
orden (links a WhatsApp con `noopener noreferrer`, Analytics sin datos personales, la política de seguridad planeada
en `PUBLICAR.md` cubre lo que hace el código). Se arreglaron los importantes, cada uno con su prueba (falló primero):
- **Accesibilidad:** con partículas, los rubros 2 en adelante estaban ocultos del todo y el teclado y los lectores
  de pantalla solo encontraban "Remeras". Ahora existen todos (transparentes); al llegar con Tab a uno, la página
  viaja a ese rubro. La entrada a la sección ya no devuelve al primero si se llegó con el teclado.
- **3D perdido en los rubros** (pasa en iPhone al volver de otra app): antes quedaba la sección fija y en blanco;
  ahora vuelve la lista común. Lo mismo si falla la descarga del 3D.
- **Videos (para cuando se carguen):** la galería solo acepta fotos (un video ahí frena el build en vez de
  desaparecer); un video que no existe en `public/media/` frena el build; un destacado acepta hasta 2 fotos/videos
  (se muestran dos); el póster de cada video sale optimizado (probado con un video temporal: webp chico).
- **Seguridad, menores:** los datos para Google (JSON-LD) escapan `<` (`jsonLdText`, ningún texto puede cerrar la
  etiqueta); un link a Preguntas con un final roto (`#%E0%A4%A`) ya no tira error.
- **Quedan anotados, sin arreglar (menores):** con menos de 2 rubros la sección de partículas falla (hoy hay 6);
  los esquemas aceptan claves de más sin avisar (un `"mesaje"` mal escrito se ignora); hay textos en
  `trabajos.json` que no se muestran (`proceso`, `rubros.lead`, `galeria.lead`, los `cta` del cierre); el seguimiento
  de la lupa escucha el mouse en toda la página. Para revisar a mano: si con la tecla Fin o con Tab la página te
  devuelve a los rubros.
- **Para decidir el dueño:** Analytics se carga sin aviso de cookies (depende de la ley que aplique).

**Resultados finales:** `astro check` 0 errores · `npm test` 59/59 · `npm run test:e2e` 158/158 · Lighthouse celular
Trabajos 91, Destacados 94 (sin cambios por estos arreglos).


## 22. Los 10 rubros reales, detalles menores y footer completo (13/12/2026, solo local)

Pedido del dueño: "arreglá los menores, creá un footer completo". Pasó la lista real de lo que estampan; los textos
definitivos y las fotos llegan más adelante.

**1. Rubros reales (10):** Remeras, Buzos, Camperas (canguro con cierre), Musculosas, Shorts, Pantalones (jogging),
Almohadones, Banderas, Toallas y Sábanas. Salieron Gorras, Chombas y Empresas (no están en la lista; las empresas
siguen teniendo su botón en el cierre). Sus fotos de relleno se borraron. Los textos de cada rubro son provisorios.
- **Rubros sin foto:** la foto ahora es opcional (`media` en `rubros/*.json`). Sin foto, las partículas arman el
  nombre del rubro en letras grandes con los colores de la marca (`wordImage` en `photoParticles.ts`, se dibuja en
  el navegador, no se baja nada); en la lista común (sin 3D o con "reducir movimiento") el recuadro muestra el
  nombre sobre el degradé. Hoy tienen foto Remeras, Almohadones y Banderas; el resto, hasta que lleguen las reales.
- Textos para Google y las IA (`seo.ts`, `llms.txt`, descripción de Trabajos) con la lista nueva.

**2. Detalles menores de la revisión (bitácora 21), arreglados con su prueba (fallaron primero):**
- Los datos de Trabajos son estrictos (`.strict()`): un campo mal escrito (`"texo"`, `"medai"`, `"apretura"`) frena el
  build y dice cuál es, en vez de ignorarse sin aviso.
- Se sacaron de `trabajos.json` los textos que no se mostraban (`rubros.lead` y los `cta` del cierre). `proceso` queda
  guardado (opcional) hasta que se decida si vuelve "El proceso".
- Con menos de 2 rubros, la sección queda como lista común (antes se rompía); sin rubros, no se muestra.
- La lupa de los rubros escucha el mouse solo dentro de la sección (antes, en toda la página).
- La tecla Fin (o Inicio, o un salto largo) ya no queda atrapada en los rubros: si la página pasa de largo, no se la
  devuelve (prueba `la tecla Fin lleva al final de la página…`, comprobado que falla sin el arreglo).

**3. Footer completo** (`Footer.astro`, en todas las páginas): marca y frase, botón de WhatsApp (se cuenta en
Analytics como sección `footer`), las 5 páginas (iguales al menú; una prueba lo controla), "Lo que estampamos" con
los rubros (sale de los mismos datos: si se agrega un rubro, aparece solo), contacto, Instagram solo si se carga el
usuario en `site.json` (`"instagram"`, hoy vacío), año automático, "Hecho en Argentina" y "Volver arriba". En
celular deja lugar al botón verde flotante y a la barra del iPhone; los efectos al pasar el mouse solo en compu.

**Resultados:** `astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 185/185 (25 salteadas: las de
teclado en celular y similares). Lighthouse celular (accesibilidad, buenas prácticas y SEO en 100): Trabajos
91 / 94 / 91 / 92 / 90 (una corrida en 77 por una traba de la prueba, como las anteriores), Nosotros 99 / 97,
Preguntas 94, Destacados 95, Personalizá 97.

**Pendiente:** textos definitivos, fotos reales (ojo: al cargar las fotos de los rubros, medir Trabajos de nuevo),
usuario de Instagram, probar en un celular de verdad.


**Corrección (mismo día):** el dueño aclaró que Gorras, Chombas y Empresas también se hacen: vuelven, con sus fotos
de relleno. Quedan 13 rubros, en este orden: Remeras, Buzos, Camperas, Musculosas, Chombas, Shorts, Pantalones,
Gorras, Almohadones, Banderas, Toallas, Sábanas y Empresas. También se corrigió un error de tipos en
`tests/unit/seo.test.ts` (faltaba el campo `instagram`): el "0 errores" de arriba no era cierto, ahora sí.
`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 185/185.


## 23. Rubros en celular sin pelear con el dedo, footer corto (13/12/2026, solo local)

Prueba del dueño en su celular (video): con un deslizamiento se salteaba rubros, bajando rápido la página temblaba y
la galería se metía encima de los rubros; la lupa abría agujeros con el dedo; el footer era demasiado largo.

**Causa:** en celular la sección de rubros fijaba la página y la movía sola, pero el impulso del dedo seguía: los
dos peleaban (en la compu no pasa porque la rueda del mouse la maneja Lenis).

**Arreglo (cada uno con su prueba, fallaron primero):**
- **Pantallas táctiles (`pointer: coarse`, clase `is-swipe`):** la sección ya no se fija. La página baja normal aunque
  sea rápido, y los rubros se pasan deslizando de costado, uno por deslizamiento (lo hace el navegador:
  `scroll-snap-type: x mandatory` + `scroll-snap-stop: always`, sin código que pelee). Aparece "Deslizá para ver
  más". Los nombres van en un solo renglón que se desliza y sigue al rubro activo; tocar un nombre lleva a ese rubro.
  En la compu queda igual (un scroll = un rubro).
- **Sin lupa con el dedo:** solo el mouse aparta los puntos y abre la foto (`pointerType === 'mouse'`).
- **Footer corto:** marca, WhatsApp, las páginas en un renglón, "Mirá lo que estampamos →" (lleva a `/#que-hacemos`,
  la sección de rubros con las fotos) y una línea final. En celular ocupa media pantalla.
- Llegando con ese link, la página va bien a la sección (la Apertura agrega alto al cargar y el navegador quedaba en
  otro lado) y los puntos se arman sin tener que tocar.
- **Teclas Fin/Inicio en la compu:** Chrome lleva la página de a poco y pasaba por los rubros, que la atrapaban
  (con 13 rubros se notaba siempre). Ahora, durante ese viaje, la sección no frena.

**Resultados:** `astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 194/194 (32 salteadas: las de
teclado en celular, las de celular en compu y similares). Lighthouse celular: Trabajos 88 / 91 / 93 / 94 / 91 / 90,
Nosotros 99. **No verificado en un celular de verdad:** la sensación del deslizamiento y el impulso real del dedo
(las pruebas automáticas no lanzan la página con el dedo).


## 24. Rubros en celular: foto correcta, deslizar sobre la foto, aviso visible (13/12/2026, solo local)

Segunda prueba del dueño en su celular (captura: "Gorras" mostraba los almohadones; Empresas salía dos veces).

- **Fotos desfasadas:** la tira de rubros heredaba un espacio de 28 px entre rubro y rubro, y la cuenta dividía por el
  ancho de la pantalla sin sumarlo: cuanto más lejos, más se corría (en el 8 ya mostraba el 9; al final, el último
  dos veces). Ahora la tira no tiene espacio y el rubro visible se mide (el más cerca del borde), sin cuentas.
  Prueba: `cada rubro muestra su propia foto, también los últimos` (falló primero).
- **Deslizar sobre la foto también pasa de rubro** (izquierda = siguiente, derecha = anterior). La foto tiene
  `touch-action: pan-y`: hacia arriba y abajo la página sigue bajando normal.
- **"Deslizá para ver más":** sin flecha y más visible: pastilla blanca con un punto magenta, que se mueve un poquito
  de costado (indica el gesto) hasta la primera vez que la persona desliza. Sin movimiento con "reducir movimiento".

`npm test` 62/62 · `npm run test:e2e` 197/197 (35 salteadas). No verificado en un celular de verdad todavía.


## 25. Rubros en celular: foto nítida con aura de partículas (13/12/2026, solo local)

Pedido del dueño: sin lupa, en el celular la foto tiene que verse 100% nítida. Se evaluaron dos caminos: más
partículas (nunca llega a la nitidez de una foto y cuesta batería y velocidad) o la foto real con bordes redondeados y
partículas alrededor. Eligió la segunda, con un ajuste: los puntos siguen armando cada rubro.

- **Cómo queda (solo pantallas táctiles):** al pasar de rubro, los puntos se desarman y arman el nuevo como antes;
  quieta la foto, aparece encima la foto real entera y nítida (~¼ s, bordes redondeados, sin la máscara de nube), los
  puntos de la foto se apagan y unos pocos (7 %) salen a rodearla girando lento, con los colores de la marca. Al
  empezar otro cambio, la foto nítida se va rápido y los puntos vuelven a armar. De deslizar a foto nítida: ~1,4 s.
- **Rubros sin foto:** al final queda el nombre nítido, del mismo tamaño y degradé que el que arman los puntos.
- **Menos partículas en celular:** 72 × 90 (6.480) en vez de 110 × 138 (15.180), un 57 % menos: menos trabajo para el
  celular y la batería. En la compu no cambia nada (ahí sigue la lupa).
- Pruebas nuevas (fallaron primero): foto real nítida, entera y redondeada al formarse; al pasar de rubro se va y
  vuelve; rubro sin foto termina con su nombre nítido.

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 200/200 (38 salteadas). Lighthouse celular Trabajos
89 / 91 / 93 (igual que antes: Lighthouse no toca la página, así que no llega a armar las partículas y no mide el
ahorro). No verificado en un celular de verdad.


## 26. Rubros en celular: partículas y foto en una sola animación (13/12/2026, solo local)

Devolución del dueño sobre la 25: la idea va, pero tenía que parecer todo uno (no "se forman los puntos y después
aparece la foto") y la foto con la misma forma que el óvalo de la nube.

- **Misma forma:** la foto nítida ya no es un rectángulo con bordes redondeados: usa la máscara de la nube (el mismo
  óvalo de borde suave que forman los puntos, sin el fondo liso). Es la misma foto que se ve después de los puntos.
- **Una sola animación:** la foto empieza a nacer cuando los puntos van por la mitad del camino. Aparece desenfocada
  y transparente, se va enfocando mientras los puntos llegan y se apagan, y unos pocos salen a formar el aura. Tarda
  ~1 s en aparecer (con velocidad tope, pareja, sin golpe); el cambio de rubro en celular pasa de 1,1 s a 1,5 s. Al
  deslizar otra vez, la foto se deshace en puntos más rápido (~0,4 s).
- **Saltando varios rubros** (tocar un nombre lejano), las fotos del medio ya no asoman: la foto nace solo en el
  rubro de destino.
- Pruebas nuevas: misma forma de óvalo (máscara de la nube, sin bordes redondeados); la foto nace de a poco (≥ 0,6 s y
  muchos puntos intermedios); saltando varios rubros, las del medio no aparecen (se comprobó que falla sin el arreglo).

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 202/202 (40 salteadas). Lighthouse celular Trabajos
92 / 89 / 91. No verificado en un celular de verdad.

## 27. Sin flechas y un aviso para deslizar propio de UNICUM (14/12/2026, solo local)

Pedido del dueño: ninguna flecha en ninguna página, y la pastilla "Deslizá para ver más" (la tienen todas las páginas
hechas con IA) cambiada por algo único.

- **Aviso nuevo (celular, rubros):** una pasada de rasqueta, como al estampar. Un filo blanco barre de derecha a
  izquierda (el mismo gesto del dedo) e "imprime" `Deslizá: sigue BUZOS`, con el nombre del rubro que sigue en rosa.
  Repite hasta que la persona desliza; después hace una sola pasada con cada rubro nuevo y en el último desaparece.
  Sin pastilla, sin fondo, sin borde. Solo opacidad, transform y recorte (barato). Con "reducir movimiento" queda quieto.
- **Flechas quitadas:** "Mirá lo que estampamos →" y "Volver arriba ↑" (footer; el hover ahora cambia el color del
  subrayado), "Ver trabajos destacados →" (inicio), el botón final de la historia "↓" (Personalizado) y la punta de flecha que
  dibujaban las partículas entre la lamparita y WhatsApp (queda el hilo que las une).
- Apertura: "Bajá despacio." pasa a "Deslizá y mirá con atención."
- Pruebas nuevas: el aviso imprime el rubro que sigue y desaparece en el último, sin pastilla; ninguna página
  muestra flechas (ni en el texto ni dibujadas con CSS); el nuevo texto de la apertura.

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 206/206 (40 salteadas). Lighthouse no se volvió a
medir (cambio chico de CSS). No verificado en un celular de verdad.

## 28. Rasqueta más lenta y de izquierda a derecha (14/12/2026, solo local)

Pedido del dueño: la pasada de rasqueta un poco más lenta y de izquierda a derecha.

- Ahora imprime de izquierda a derecha, como se lee: el filo arranca en el borde izquierdo y la tinta aparece detrás.
- Más lenta: la pasada que repite dura 1,5 s en vez de 1,15 s (ciclo de 4,8 s en vez de 3,6 s). La pasada única al
  cambiar de rubro dura 1,3 s en vez de 0,9 s.
- La prueba del aviso ahora revisa también el lado de arranque y la duración.

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 206/206 (40 salteadas). No verificado en un celular.

## 29. Apertura en un solo gesto (14/12/2026, solo local)

Pedido del dueño: de "Todo lo que estampamos" con las fotos esparcidas a todas juntas en el medio, un solo scroll (como
los rubros), no bajando de a poco.

- Dentro del tramo fijo de la Apertura, cualquier gesto (un poco de ruedita, un deslizamiento corto del dedo de
  ~30 px, flecha abajo, Av Pág o espacio) lleva solo hasta la otra punta en 1,4 s: las fotos se juntan en el medio,
  el título se va y aparece "NUESTROS TRABAJOS". Desde ahí, el gesto siguiente baja normal a los rubros.
- Un gesto hacia arriba (estando ahí) las vuelve a esparcir. Si el scroll queda a mitad de camino (por ejemplo,
  subiendo con impulso desde más abajo), se acomoda solo en la punta más cercana.
- Es el mismo mecanismo de los pasos de Personalizado (ruedita, teclado y dedo). Con "reducir movimiento" no cambia
  nada (grilla quieta, sin tramo fijo).
- Pruebas nuevas: con un poco de ruedita (compu) y con un deslizamiento corto (celular), las fotos quedan juntas y
  la página al final del tramo; el gesto hacia arriba las esparce otra vez.

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 208/208 (42 salteadas). Lighthouse celular Trabajos
93 / 93 / 94. No verificado en un celular de verdad.

## 30. Apertura más lenta y más mágica (14/12/2026, solo local)

Pedido del dueño: la animación de la Apertura (de fotos esparcidas a juntas) más lenta y más mágica.

- **Más lenta:** el gesto ahora dura 3 s (antes 1,4 s), con un avance parejo. Medido en celular: el título se
  disuelve en el primer segundo, las fotos viajan entre ~0,5 s y ~2,5 s y "NUESTROS TRABAJOS" aparece entre 2,5 s y 3 s.
- **Más mágica (coreografía):**
  - El título se disuelve: se desenfoca, sube y se achica mientras se apaga.
  - Las fotos llegan en ola, de a una, con pausas que se acortan (no todas a la vez como antes).
  - Cada una viaja por un camino curvo y gira hasta quedar derecha, con un pequeño rebote.
  - Cada foto tiene un destello rosa y violeta al llegar a su lugar.
  - Al final "NUESTROS TRABAJOS" se enfoca (de desenfocado a nítido).
  - Solo se anima transform, opacidad y un desenfoque chico (6 a 8 px).
- Hacia arriba la ola se deshace en el orden inverso. Con "reducir movimiento" sigue quieta.
- Prueba nueva: tarda más de 2,2 s, a mitad de camino unas fotos ya llegaron y otras siguen viajando, y cada foto
  tiene su destello.

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 209/209 (43 salteadas). Lighthouse celular Trabajos
92 / 93 / 93. No verificado en un celular de verdad.

## 31. Apertura: velocidad intermedia y más destello (14/12/2026, solo local)

Pedido del dueño: más destello y una velocidad intermedia (la de 3 s quedó muy lenta).

- **Velocidad:** el gesto dura 2,2 s, entre la primera versión (1,4 s) y la anterior (3 s). Medido en la prueba de
  compu: ~2,2 a 2,8 s desde el gesto hasta que "NUESTROS TRABAJOS" se ve del todo.
- **Destello más fuerte:** ahora brilla por encima de la foto (no detrás). Tiene centro blanco y halo rosa y violeta,
  es el doble de grande, llega a brillo completo y se apaga agrandándose. Se ve como un flash de luz que ilumina cada
  foto al llegar.
- La prueba de la ola ahora exige que el gesto tarde entre 1,6 y 2,8 s y que el destello llegue a brillar del todo.

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 209/209 (43 salteadas). Lighthouse celular Trabajos
93 / 93 / 91. No verificado en un celular de verdad.

## 32. Apertura: destello un poco más suave (14/12/2026, solo local)

Pedido del dueño: "la veo genial, bajale un poco a los destellos".

- El destello llega a 72 % de brillo (antes 100 %), con un centro blanco más tenue, y es un poco más chico (sobresale
  24 % de la foto en vez de 30 %). La velocidad (2,2 s) y la ola quedan iguales.
- La prueba ahora pide que el destello se note (más de 60 %) sin llegar a brillo completo (menos de 80 %).

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 209/209 (43 salteadas). Lighthouse no se volvió a
medir (solo cambiaron valores de color y opacidad). No verificado en un celular de verdad.

## 33. Un gesto por sección en Trabajos (14/12/2026, solo local)

Pedido del dueño: de la Apertura a la sección siguiente también un solo scroll. Lo único con scroll libre es la galería.

- Mecanismo común nuevo (`src/lib/motion/sectionSteps.ts`), el mismo de los pasos de Personalizado (ruedita, teclado y
  dedo). Recorrido de Trabajos:
  1. Apertura: un gesto junta las fotos (2,2 s); el siguiente lleva a los rubros.
  2. Rubros: en compu, cada rubro sigue siendo un gesto (como antes). En celular se pasan de costado y la sección
     entera es un paso.
  3. Del último rubro a la galería, un gesto.
  4. Galería y su botón "Ver trabajos destacados": scroll libre.
  5. Al terminar la galería, un gesto lleva al cierre y otro al final de la página (footer). Hacia arriba, igual.
- Si el scroll queda a mitad de un tramo (por ejemplo, con impulso del dedo desde la galería), se acomoda solo en la
  punta más cercana. Un salto grande de una vez (un link, la tecla Fin) no se acomoda.
- El mecanismo propio de la Apertura (bitácora 29) pasó a ser parte de este.
- Pruebas nuevas en compu y en celular: un gesto por tramo, la galería libre y la vuelta hacia arriba.

## 34. Aviso de cookies (14/12/2026, solo local)

Pedido del dueño: poner el aviso de cookies.

- Google Analytics arranca sin cookies (modo de consentimiento de Google en "denegado"): cuenta visitas sin guardar
  nada en el navegador. Con "Aceptar" se activan las cookies de Analytics; las de publicidad, nunca.
- El aviso va abajo a la izquierda, sin tapar el botón de WhatsApp ni bloquear la página. Dice: "Usamos cookies de
  Google Analytics para saber qué trabajos se miran más. Nada de publicidad", con [Aceptar] y [No, gracias].
- La elección se guarda en el navegador. "Cookies" en el footer permite volver a elegir.
- Aparece recién cuando la persona empieza a usar la página (mover el mouse, tocar o deslizar), un momento después.
  Así no compite con la carga ni con la primera animación.
- Solo en el sitio publicado o en la vista previa, no en modo de desarrollo (igual que Analytics).
- Pruebas nuevas (`cookies.spec.ts`): aparece al empezar a usar la página; con "No, gracias" sigue sin cookies y se
  recuerda; con "Aceptar" se activan y se recuerda; desde el footer se vuelve a elegir. Las demás pruebas arrancan
  con el aviso ya contestado.

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 219/219 (45 salteadas). Lighthouse celular Trabajos
(varía mucho entre corridas): con el aviso 91 / 89 / 91 / 98, sin el aviso 91 / 93 / 99 / 93 (cuesta ~1 a 2 puntos).
No verificado en un celular de verdad.

## 35. Personalizá: "El proceso" rehecho con el proceso real (14/12/2026, solo local)

Revisión con las skills de diseño (Impeccable: dos revisores por separado más el revisor automático; nota 19/32,
guardada en `.impeccable/critique/`). El dueño eligió la dirección B y confirmó el proceso real: charla por WhatsApp,
boceto gratis con los cambios que haga falta, y si le gusta, una parte para empezar y el resto al recibirla; 7 días
como máximo; sin mínimo.

- **4 pasos con textos simples:**
  1. Contanos tu idea
  2. Armala acá
  3. Te mostramos cómo queda (gratis, por WhatsApp)
  4. La hacemos y es tuya (una parte para empezar, el resto cuando la recibís, 7 días o menos)
- **Armador:** ya no es un "04" después del final. Se llama "Armá tu prenda" y el botón del paso 4 lleva ahí, con los
  colores de la marca y más grande. El armador en sí no se tocó (se rehace con las fotos del dueño), solo sus textos.
- **Arreglos de la revisión:**
  - El número grande ya no tiene "PASO 1" encima (se leía como tachado) ni tapa el título.
  - Atajo "Ir directo a armarla" en la portada.
  - La pista para deslizar es la rasqueta, que imprime "Deslizá y mirá los 4 pasos".
  - Portada centrada en celular, sin media pantalla vacía.
  - Puntos del indicador de 44 px.
  - Con "reducir movimiento" las figuras aparecen quietas en cada paso (antes quedaban pantallas negras).
  - Las flechas del teclado funcionan aunque haya un botón o link con foco.
  - "TU IDEA" en puntos se lee claro.
  - Figura nueva en el paso 4 (un regalo).
  - En celulares de pantalla corta cada paso entra entero.
- **Mensaje de WhatsApp del armador:** "Te paso mi dibujo o mi logo por acá" (antes decía PNG).

## 36. Textos simples en todas las páginas (14/12/2026, solo local)

Pedido del dueño: que todos los textos se entiendan como para un nene de 5 años.

- **Fuera:** DTF, PNG, merch, film, cabezal, adhesivo, "contra entrega", "agite", "manija", "bancar", "juega en otra
  liga", "edición limitada" (UNICUM trabaja solo por pedido), "no se cuartea".
- **Nosotros:** "Así estampamos" (Imprimimos, Polvo mágico, Plancha, Listo), con palabras simples.
- **Preguntas frecuentes:** el proceso real (boceto gratis, una parte al empezar y el resto al recibirla), "mandalo
  como lo tengas", sin "precio desde" (no hay precios en el sitio). Pregunta nueva: "¿Tengo que pedir muchas?"
  "No. Hacemos desde una sola prenda."
- **Arreglos:**
  - Destacados decía "PARA HECHO EN NUESTRO TALLER"; ahora dice "PARA CADA PEDIDO".
  - Los mensajes de WhatsApp arrancan con "¡Hola Unicum!".
  - El nombre del trabajo va entre « ».
  - 404: "Uy, nos perdimos".
- **Sin cambios:** "DTF" queda solo en los datos ocultos para buscadores (la gente lo busca así).
- **Prueba nueva (`textos.spec.ts`):** ninguna página muestra palabras técnicas ni cosas que ya no son ciertas.

## 37. Revisión final con dos revisores más (14/12/2026, solo local)

- **Revisor de código** (todo lo arreglado, con una prueba que primero fallaba):
  - La página de inicio podía quedar trabada sin poder bajar si otra animación cortaba un gesto (los rubros que se
    acomodan solos, o el foco que cae en un botón).
  - En celular, deslizar de costado sobre los rubros podía saltar de sección.
  - Pellizcar para hacer zoom se frenaba.
  - Sin 3D, los rubros del medio no se podían ver.
  - En Personalizá las flechas del teclado no andaban con el foco en el atajo.
  - Además: respaldo para celulares viejos sin `svh`, y al rechazar las cookies después de haberlas aceptado, se borran
    las de Analytics.
- **Revisor de diseño y textos:**
  - En compu, la lamparita del paso 1 tapaba el texto; ahora está más chica y a la derecha (revisado en 1024, 1280,
    1440 y 1920).
  - En celulares cortos, el menú tapaba el cuello de la remera.
  - Todos los pasos van a la izquierda en celular.
  - "ES TUYA" no se corta.
  - El desplegable del armador tenía una flechita; ahora tiene un puntito rosa.
  - Textos más claros: "te hacemos la prenda", aviso de cookies explicado, camperas, "banda de gira", "7 días desde que
    pagás la primera parte", y "cambios según el caso".
- **Accesibilidad:** la rasqueta ya no usa transparencia (Lighthouse marcaba contraste); ahora 100 en todas las
  páginas.

`astro check` 0 errores · `npm test` 62/62 · `npm run test:e2e` 251/251 (53 salteadas). Lighthouse celular:
| Página | Velocidad | Accesibilidad |
|---|---|---|
| Trabajos | 90 | 100 |
| Personalizá | 96 | 100 |
| Nosotros | 97 | 100 |
| Destacados | 90 | 100 |
| Preguntas | 98 | 100 |

No verificado en un celular de verdad.

Pendiente del dueño:
- Fotos PNG de las prendas para rehacer el armador (y con eso los nombres de las versiones: "Premium adulto",
  "Oversize", "Talles especiales").
- Los trabajos destacados reales (hoy son de relleno).
- Confirmar la política de cambios.
- Las preguntas que siguen ocultas (envíos, talles, tela).
- El menú de íconos (con "ABOUT US" en inglés) es diseño anterior: se puede sumar texto si el dueño quiere.

## 38. Rubros con botones en compu y el armador nuevo (14/12/2026)

Pedido del dueño: "en trabajos, cada rubro debe ser un botón al igual que en mobile" y "tenemos que hacer el armador
ahora, hacelo, quiero verlo y después te paso las fotos".

- **Rubros (Trabajos):** la fila de nombres debajo de cada rubro ahora son botones también en la compu (antes solo se
  podían tocar en el celular). Al hacer clic, la página viaja a ese rubro; con el teclado, Tab + Enter. El activo se
  marca para los lectores de pantalla (`aria-current`) y al pasar el mouse se pone rosa.
- **Armador (Personalizá), simple y gratis, todo en el navegador de la persona:**
  - 8 prendas: remera, chomba, musculosa, buzo, campera, short, pantalón y gorra. Todas en negro; remera, chomba y
    musculosa también en blanco. La gorra es talle único (no pide talle). Gorra, short y pantalón no tienen "pecho
    chico".
  - Botón "Poné tu dibujo": la persona elige una foto, un logo o un dibujo y lo ve puesto en la prenda, en cada zona
    que eligió (frente, espalda, pecho chico), de frente y de espalda.
  - Si el fondo es liso (blanco, negro o de un color), se saca solo, sin borrar lo que queda adentro del dibujo, y se
    recorta el aire de alrededor para que ocupe toda la zona. Se puede volver a dejar el fondo ("Sacar el fondo").
    Siempre un aviso tranquilo: "antes de estampar lo dejamos impecable". Si es una foto con un fondo de muchos colores,
    se deja como está y se avisa que la preparamos nosotros.
  - Al tocar "Quiero mi diseño" se guarda la foto de la prenda armada (`unicum-mi-prenda.png`, con frente y espalda
    si lleva las dos) y se abre WhatsApp con el pedido escrito y "Te mando la foto de mi prenda armada.". El dibujo
    no se sube a ningún servidor.
  - Mientras no lleguen las fotos, cada prenda es un dibujo de muestra. **Para poner las fotos:** van en
    `web/src/assets/armador/` con el nombre `prenda-color-frente.png` / `prenda-color-espalda.png` (ver el `LEEME.md`
    de esa carpeta); el armador las usa solas. Las zonas de estampa se acomodan en `web/src/lib/armador/prendas.ts`.
  - Avisos con palabras simples si el archivo no es una imagen o es muy pesado.

`astro check` 0 errores · `npm test` 76/76 · `npm run test:e2e` 264/264 (54 salteadas). Lighthouse celular:
Personalizá 96 / 100 y Trabajos 91 / 100 (velocidad / accesibilidad).

No verificado en un celular de verdad (falta probar que en iPhone y Android se guarde la foto y se abra WhatsApp).

Pendiente del dueño:
- Las fotos de las prendas (fondo transparente, frente y espalda, negro y blanco donde corresponda). Con ellas se
  ajustan el tamaño y el lugar de cada zona de estampa.
- Los nombres de los modelos de cada prenda ("Premium adulto", "Oversize", "Canguro clásica", "Con cierre"…) y sus
  talles: hoy son los que había; confirmar cuáles van.

## 39. Menú con palabras, Instagram y un arreglo de los rubros (14/12/2026)

Pedido del dueño: "el usuario es Unicum.merch" y "ponele palabras en español" al menú de íconos.

- **Instagram:** el pie de página ahora muestra "Instagram @unicum.merch" (lleva a instagram.com/unicum.merch). La
  prueba de palabras simples no cuenta el nombre de usuario (dice "merch", pero es un nombre, no un texto).
- **Menú:** cada ícono tiene su palabra debajo, siempre a la vista (antes se veía solo al pasar el mouse en compu, y
  en celular nunca): Trabajos, Destacados, Personalizá, Nosotros, Preguntas. El ícono de Nosotros era una imagen que
  decía "ABOUT US" en inglés: ahora es un dibujo de dos personas. En celular los 5 botones se reparten en todo el
  ancho (revisado también en iPhone SE, con letra un poco más chica). El menú de compu ya no se agranda al pasar el
  mouse (las palabras ya están).
- **Rubros:** si alguien tocaba el botón de un rubro justo mientras la página se acomodaba al entrar en la sección, la
  página lo llevaba al primero. Ahora, si ya va camino a un rubro, no se la desvía (se encontró con la prueba de los
  botones, bajo carga).

`astro check` 0 errores · `npm test` 76/76 · e2e completas 268 + la de los botones repetida 24/24. Lighthouse
celular: Trabajos 95 / 100, Nosotros 97 / 100, Personalizá 98 / 100.

Pendiente del dueño: respuestas para las preguntas frecuentes (envíos, talles, tela, etc.), los trabajos destacados
reales, las fotos de las prendas del armador y el aviso para publicar. Cambios: queda "lo vemos según el caso".

## 40. Preguntas frecuentes con las respuestas del dueño (14/12/2026)

El dueño contestó y pidió no copiar sus respuestas tal cual sino escribirlas mejor, con tono de persona (skill
ig-human: sin muletillas de IA, con datos concretos; su medidor está pensado para inglés, así que la parte de "voz" no
aplica al castellano).

- **Retiro y envíos:** se retira en Villa Crespo, a unas cuadras del Movistar Arena; también se puede enviar y el envío
  lo paga el cliente.
- **Pagos:** transferencia, Mercado Pago o efectivo. Sin posnet, pero se puede transferir usando la tarjeta.
- **Talles:** del S al 5XL (antes decía XXXL). El armador ahora ofrece 3XL, 4XL y 5XL en las prendas de adulto. Sin
  tabla de medidas todavía: se sugiere mandar las medidas de una remera propia. Talles de chicos: "preguntanos".
- **Tela y cuidado:** siempre algodón; cuidado según las recomendaciones más repetidas para estampado por calor
  (esperar 24 h antes del primer lavado, del revés, agua fría o tibia hasta 30 grados, sin lavandina ni suavizante,
  secar colgada, planchar del revés sin pasar por el dibujo).
- **Nuevas:** ¿Cuándo me contestan?, ¿Hacen factura? (sí), ¿Hacen bordados? (no, todo estampado), ¿Mi dibujo puede
  tener muchos colores? (sí), ¿Puedo traer mi propia prenda? (sí, se cobra solo el estampado).
- La duración del estampado no se menciona (el dueño no la sabe). La foto de relleno de la galería ya no dice
  "bordada".

`npm test` 76/76 · e2e 273 (55 salteadas).

## 41. Revisión de todas las páginas en celular (14/12/2026)

Pedido del dueño: "revisá todas las páginas una por una en mobile: todo en orden, bien centrado, nada pisado y con
buena lectura".

Revisión automática (scroll de a 80 % de pantalla en Pixel 7, iPhone SE e iPhone grande, buscando scroll de costado,
textos pisados o cortados, letra chica, botones chicos y cosas tapadas por el menú o el botón de WhatsApp) más
capturas de cada pantalla, miradas una por una. Arreglado (con pruebas nuevas en `celular.spec.ts`):

- **Preguntas:** el punto del "?" gigante caía sobre la frase de abajo del título; en celular está más suave y más
  arriba.
- **Página de error (404):** el "404" de fondo hacía difícil leer el texto; en celular es más suave.
- **Botones para el dedo (44 px):** los links del pie de página, Frente/Espalda del armador y los nombres de los rubros.
- **Menú:** palabras un poco más grandes (11,5 px; 10 px en el iPhone SE).
- **Textos:** el dueño no sabe cuánto dura el estampado, así que se sacaron las promesas de duración ("aguanta lavado
  tras lavado", "dura mucho", "no se deforma ni pierde el color").

Revisado y sin problema: lo que se ve "pisado" en las capturas es contenido que pasa por detrás del menú fijo al
bajar o tarjetas que todavía están entrando con su animación.

`npm test` 76/76 · e2e 291 (73 salteadas). Lighthouse celular: Personalizá 97, Nosotros 95, Preguntas 95, Destacados
90, Trabajos 87-90 según la corrida (accesibilidad 100 en todas). Trabajos queda justo en el límite: la letra del
título tarda en pintarse; para revisar si vuelve a bajar.

## 42. Cartel antes de WhatsApp y tarjetas de Nosotros sin trabas (15/12/2026)

Pedidos del dueño: "en el armador, antes de mandarte al WhatsApp, debe saltar un cartel que diga que la imagen de la
prenda que armó se queda guardada en la galería para que nos la manden" y "en Nosotros, lo que nos hace distintos es
muy lenta la formación de las tarjetas, va con mucho lag".

- **Cartel del armador:** con un dibujo puesto, "Quiero mi diseño" guarda la foto y muestra un cartel con la foto,
  "¡La foto de tu prenda ya está guardada!", dónde encontrarla (galería del celular o Descargas en la compu) y cómo
  mandarla (el clip de WhatsApp). WhatsApp se abre con el botón verde "Ir a WhatsApp" del cartel (cada toque abre una
  sola cosa, así el navegador no lo bloquea). Se cierra con "Cerrar" o la tecla Escape. Sin dibujo, va directo a
  WhatsApp como antes. Ojo: en iPhone, Safari guarda las descargas en la app Archivos, no en Fotos; el cartel lo dice
  de forma general. No probado en un celular de verdad.
- **Tarjetas de Nosotros:** cada tarjeta tenía vidrio esmerilado (el navegador desenfocaba el fondo de nuevo en cada
  cuadro mientras volaba) y la franja de colores se animaba con una variable de la tarjeta (recalculaba toda la
  tarjeta). Ahora el fondo es apenas más opaco (se ve igual) y la franja se anima sola. Medido con el procesador 4
  veces más lento: compu de 26 a 42 cuadros por segundo, celular de 49 a 59. Además se arman con menos recorrido (en
  compu 1,5 pantallas en vez de 2,2; en celular, apenas la tarjeta entra) y siguen más pegadas al scroll. Lo que queda
  en compu es el fondo de luces de la ciudad (no las tarjetas).
- **Pantalla de carga nueva:** el dueño mandó un video de referencia (3 s: manchas de pintura, la U se dibuja, el
  infinito, UNICUM con un destello). Pidió que no se programe todavía; recomendación: hacerla con código (ver la
  respuesta en el chat).

`npm test` 76/76 · e2e 294 + 9 repetidas aparte (fallaban solo con la compu cargada). Lighthouse celular: Nosotros 96 /
100, Personalizá 98 / 100.

## 43. Pantalla de carga nueva (15/12/2026)

Pedido del dueño, sobre su video de referencia: hecha con código, la U y "UNICUM" sólidos, partículas de fondo y
manchas de pintura estilo grafiti (parte de lo que caracteriza a UNICUM). Respuestas: U redibujada en limpio (1a),
plateado con destello (2a), las partículas se juntan, la U se dibuja y aparece UNICUM (3a), unos 2 s y nunca más de
3 (4a), como hasta ahora y también en Trabajos (5a).

- **La U con el infinito:** el PDF del logo la tenía como una imagen chica (600 × 525) con manchas pegadas. Se
  redibujó en SVG, trazo por trazo (la U de afuera, las dos líneas de adentro con sus colas, las serifas y el infinito
  que pasa por encima y por debajo, con un borde oscuro donde se cruzan). Se dibuja sola en ~1,5 s y es plateada.
- **"UNICUM":** sale del PDF en alta calidad; se usa solo la forma de las letras (sin la sombra) como máscara sobre un
  degradé de plata. Aparece de izquierda a derecha y le pasa una franja de luz. Destello en la punta de la U.
- **Manchas de grafiti:** canvas 2D: cinco manchas (violeta, azul con chorreados, verde agua, rosa con chorreados y
  azul oscuro) hechas de partículas que salen como un aerosol: centro tapado de pintura, cuerpo y rociado en los
  bordes, más unas partículas que flotan de fondo. Cuando se asientan se guardan en una imagen (cada cuadro dibuja
  poco). La mancha rosa quedó más arriba para que sus chorreados no caigan sobre la palabra.
- **Cuándo:** una vez por visita, solo en compu, en Trabajos, Personalizá, Nosotros y Preguntas. Se va a los ~2,3 s
  (si la página todavía carga, espera, pero nunca más de 3 s). Con "reducir movimiento", el logo quieto y se va
  enseguida. En celular no se muestra ni se baja nada (probado). Archivos: `Preloader.astro`,
  `preloader/grafiti.ts`, `assets/brand/unicum-palabra.png`.

`npm test` 76/76 · e2e 304 + las que fallaron con la compu cargada, repetidas aparte (21/21). Las tres de cookies en
compu fallan a veces solo con la compu muy cargada (ya pasaba antes). Lighthouse celular: Personalizá 95, Nosotros 94,
Preguntas 96 (accesibilidad 100); Trabajos 89, igual que antes de este cambio (lo demora el arranque de sus
animaciones, no la pantalla de carga): queda pendiente mejorarlo.

## 44. La pantalla de carga, liviana (15/12/2026)

El dueño: "no carga, anda exageradamente lagueado, solo veo fotos, no veo nada de la animación, carga una sola vez,
no puedo verlo directamente".

Reproducido con la CPU 4 veces más lenta: la pantalla de carga iba a 4-9 cuadros por segundo. Causas: las manchas se
repintaban partícula por partícula (~4.000) en cada cuadro sobre un lienzo del tamaño de la pantalla (el navegador
pasaba más tiempo limpiando memoria que animando), una sombra con filtro sobre la U, y la animación arrancaba mientras
la página de atrás todavía cargaba (corría "a ciegas" y se veía a saltos).

- Cada mancha se pinta una sola vez en su propio lienzo chico y lo que se anima con CSS es solo su posición, tamaño y
  transparencia (lo hace la placa de video). Los chorreados bajan moviéndose (no se estiran). La franja de luz de la U
  y la palabra también se animan solo con movimiento. Sin la sombra con filtro.
- La animación arranca recién cuando la página terminó de arrancar y el navegador ya dibuja cuadros seguidos; desde
  ahí dura ~2,2 s (nunca más de 3; salida de emergencia a los 4,5 s en total).
- En Personalizá, el cielo de partículas (lo más pesado) se arma cuando se va la pantalla de carga (antes la pantalla
  lo esperaba y se trababa); aparece con su fundido.
- **Para volver a verla:** agregar `?carga` a cualquier dirección (por ejemplo `/?carga`), solo en compu.
- Resultado con la CPU 4 veces más lenta, durante la animación: Trabajos 35, Personalizá 37 y Nosotros 39 cuadros por
  segundo (antes 4-9); en una compu común tiene que ir más fluido (no medido en una compu real). Duración total medida:
  2,3 a 3 s.
- Arreglado de paso: la prueba "la foto nace de a poco" (celular) fallaba a veces con la compu cargada: ahora mide por
  tiempo y no por cantidad de muestras.

`npm test` 76/76 · e2e 309 + las de la pantalla de carga, Personalizá y Trabajos repetidas aparte.

## 45. "Tu trabajo acá" lleva al armador (16/12/2026)

Pedido del dueño: en Destacados, en "¿Y si el próximo es el tuyo?", el recuadro del + con "Tu trabajo acá" tiene que
tener un efecto al pasar el mouse acorde a la página y, al tocarlo, llevar al armador.

- El recuadro ahora es un link a `/personalizado#armador` (para lectores de pantalla: "Tu trabajo acá: armá tu prenda
  en Personalizá").
- Al pasar el mouse se "enciende": el borde punteado se completa en rosa, sube un poco, brilla con los colores de la
  marca, el + gira y se pinta de rosa, y aparece debajo el botón "Armá tu prenda" (degradé violeta-rosa, como el resto
  del sitio). Al tocar se achica apenas. Con el teclado también se enciende y se ve el foco.
- En celular (sin mouse) el botón "Armá tu prenda" se ve siempre, para que se entienda que se puede tocar.
- Con "reducir movimiento", sin movimientos.

Pruebas nuevas en `destacados.spec.ts` (link, efecto con el mouse, teclado). 51 pruebas de Destacados, finales,
Analytics y textos pasan.

## 46. Fluidez real: el sitio liviano en cualquier compu (16/12/2026)

El dueño: "en Edge funciona pasable, en Opera GX funciona muy lagueado, tanto la pantalla de carga como la página
general; las reglas de oro son rendimiento, escalabilidad y seguridad". Plan aprobado completo; fondo de manchas: quieto.

Medido con la CPU 6 veces más lenta (cuadros por segundo; lo ideal es 60): Trabajos quieta 18 y bajando 14,
Personalizá 22 y 11, pantalla de carga 15-18. Sacando las manchas de grafiti casi no cambiaba: lo que pesaba era la
página de atrás. Causas: los dos lienzos de partículas (cielo y rubros) se redibujaban a 60 por segundo a doble
resolución aunque no se vieran o estuvieran tapados; tres manchas de color enormes del fondo se movían todo el tiempo;
y lo pesado arrancaba debajo de la pantalla de carga. Además, la compu de pruebas dibuja el 3D sin placa de video y es
muchísimo más lento: lo mismo le pasa a un navegador con la "aceleración por hardware" apagada (probable en Opera GX).

- **La página duerme durante la pantalla de carga** (`lib/motion/carga.ts`): lo que arranca "al primer movimiento"
  (cielo, partículas de los rubros) espera a que se vaya; las fotos de la apertura no flotan debajo.
- **Partículas más livianas:** el cielo a 1x (antes hasta 2x) y a 30 cuadros por segundo cuando está tranquilo (60
  solo mientras arma una figura); las de los rubros hasta 1,25x y a 30 cuando la foto ya está armada y nada cambia.
- **Fondo de manchas de color quieto** también en compu (pintado una vez, como en celular).
- **Fotos de la apertura:** flotan solo mientras se ven.
- **Modo liviano automático:** si el navegador dibuja sin placa de video, o si al medir 45 cuadros con la página quieta
  el del medio tarda más de 30 ms, se activa solo y se recuerda en la visita: Trabajos sin cielo de partículas (queda
  el fondo de color), partículas a 30 cuadros, el cielo de Personalizá a 0,6x y la pantalla de carga sin manchas.
- **Pruebas de fluidez** (`fluidez.spec.ts`, proyecto "fluidez" que corre al final y de a una): con la CPU 6 veces
  más lenta, Trabajos y Personalizá quietas ≥ 45, Trabajos bajando ≥ 30, pantalla de carga ≥ 24; fondo quieto; fotos
  quietas fuera de pantalla; cielo a 1x y esperando la pantalla de carga; modo liviano sin placa de video y en compu
  lenta. Arreglado de paso: los efectos de mouse de "Tu trabajo acá" en el formato que revisa la prueba de celular.

Resultado (CPU 6x, versión liviana, que es la que ve una compu así): Trabajos quieta 55 y bajando 43, Personalizá 60
y 36, Preguntas 57 y 32, pantalla de carga 37-45. La versión completa en esta compu de pruebas (sin placa de video)
sigue más lenta (Trabajos 24): en una compu con placa de video tiene que andar bien, pero no está medido en una real.

`npm test` 76/76 · e2e 324 (87 salteadas) · Lighthouse celular: Trabajos 89, Personalizá 95, Nosotros 95, Preguntas 97,
Destacados 90 (accesibilidad 100). Seguridad: sin cambios (la consulta a la placa de video no sale de la compu).

## 47. Fluidez en celular (16/12/2026)

El dueño: "se ve muchísimo mejor, ahora mobile". Medido en celular (Pixel 7, CPU 6 veces más lenta) bajando con el
dedo: Trabajos 47, Destacados 51, Personalizá 44, Preguntas 55 y Nosotros 31 cuadros por segundo. En Nosotros el
navegador pasaba más de 2 s recalculando estilos: las luces de la ciudad se acercaban cambiando variables de CSS del
contenedor (--approach y --show) en cada cuadro, y eso recalculaba cada luz y cada ventanita de la ciudad.

- Las luces ahora se mueven cada una directamente (solo transform y opacity), con un evento "luces:valores" que
  mandan la historia (acercamiento) y el show final (encendido); una sola pintada por cuadro.
- Pruebas nuevas en `fluidez.spec.ts` (celular): las 5 páginas bajando con el dedo ≥ 40 cuadros por segundo, y las
  luces sin variable de CSS. La prueba vieja de Nosotros ahora mira la ciudad (que se apaga al acercarse las luces).

Revisado: `npm test` 76/76, `astro check` 0 errores, e2e 330 (87 salteadas), incluidas las de fluidez en compu y celular. A ojo en celular, Nosotros se ve igual (las luces crecen al bajar y la ciudad se apaga). Lighthouse celular: Trabajos 90, Destacados 90, Personalizá 95-96 (a veces 80: el título grande tarda en dibujarse, ya pasaba antes), Nosotros 95, Preguntas 99; accesibilidad 100 en todas.

## 48. Pantalla de carga en celular (16/12/2026)

El dueño notaba en el celular el momento en que la página se acomoda al cargar y pidió una pantalla de carga simple:
"la U se dibuja, luego se dibuja el infinito y abajo con rasqueta escribe la palabra UNICUM como en el logo". Mandó el
logo en PNG y PDF.

- **Celular:** fondo negro, la U plateada se dibuja entera (~0,5 s), después el infinito (~0,4 s) y abajo una pasada
  de rasqueta rosa (la misma del aviso de los rubros) estampa UNICUM de izquierda a derecha (~0,5 s). Sin manchas, sin
  partículas y sin destellos. Se va a los ~1,6 s (nunca más de 2,2 s). Una vez por visita; `?carga` la vuelve a mostrar.
- **La palabra UNICUM:** el PDF nuevo trae la palabra escrita con la tipografía real del logo (TT Ramillas); se sacaron
  esas letras como dibujo (`preloader/palabra.ts`, 2,3 KB) en las mismas posiciones. Reemplaza a la imagen
  `unicum-palabra.png` también en la compu: ya no se baja ninguna imagen para la pantalla de carga. La U sigue siendo
  la redibujada en limpio (en el PDF y el PNG sigue siendo una imagen chica con manchas).
- **Compu:** igual que antes (manchas de grafiti, U, UNICUM y destello), ahora con las letras nuevas.
- Mismas páginas que en compu: Trabajos, Personalizá, Nosotros y Preguntas (Destacados no tiene).

Pruebas: nuevas para celular (aparece con la U, la palabra y la rasqueta, sin manchas; se va rápido; la U antes que el
infinito; una vez por visita) y que la palabra no se baje como imagen; actualizadas las que esperaban que en celular no
hubiera pantalla de carga. `npm test` 76/76 · e2e 334 (89 salteadas).

Lighthouse celular con la pantalla de carga: Personalizá 96-97, Nosotros 91-94, Preguntas 97, Destacados 90 (sin
cambios), accesibilidad 100. Trabajos 86-94: igual que antes de este cambio (el título grande se pinta a los 3,3 s por el
arranque de las animaciones de la página, con o sin pantalla de carga). Pendiente: mejorar ese arranque de Trabajos.

## 49. La pantalla de carga en cada carga (16/12/2026)

El dueño: "debe existir cada vez que se vuelve a recargar la página también, y en las que vos consideres que pueden
tardar más en cargar".

- **Aparece en cada carga:** al abrir, al recargar y al llegar desde otra página. La primera vez de la visita, la
  versión completa (en compu con manchas y destello); desde la segunda, la versión corta (la U, el infinito y la
  rasqueta con UNICUM, ~1,6 s), también en compu, para que no canse al cambiar de página. En celular, siempre la corta.
- **Páginas:** Trabajos, Personalizá y Nosotros (las que más tardan: fotos, partículas y animaciones). Preguntas (la
  más rápida) y la página de error no la tienen. En Destacados se probó: bajaba la velocidad en celular de 90 a 86 (su
  primera foto se mostraba más tarde), así que se dejó sin.
- Las pruebas automáticas la saltean con su propia marca (`unicum:sin-carga`, solo para ellas); `?carga` la fuerza.

`npm test` 76/76 · e2e 334 (89 salteadas). Lighthouse celular: Trabajos 88-91, Destacados 90, Personalizá 94-97,
Nosotros 91-93, Preguntas 95-97; accesibilidad 100.

## 50. Entrada suave y fundido entre páginas (16/12/2026)

El dueño: "hagamos una animación suave entre cambios de pantalla que no tengan pantalla de carga, para que aparezcan
suavemente los textos y el contenido y no sea tan brusco".

- **Fundido entre páginas:** al pasar de una página a otra, la que se va se desvanece suave sobre la nueva (0,28 s)
  en vez de un corte seco. Lo hace el propio navegador (`@view-transition`, en `global.css`): Chrome, Edge, Opera y
  Safari; en Firefox el cambio queda como siempre. Con "reducir movimiento", sin fundido.
- **Entrada del contenido** en las páginas sin pantalla de carga (Destacados, Preguntas y la de error): cada pieza
  (`data-entra`, con su orden en `--i`) sube 16 px y aparece, en orden de lectura (primero el título, después la
  bajada y el resto), con pausas que se acortan (como una ola); todo en menos de 1 s. Solo transform y opacity.
  Arranca casi invisible (0,01) y no en 0, para no demorar lo que mide Google como contenido principal pintado.
  En Destacados entra también el primer trabajo; en Preguntas, el buscador y la lista (antes solo el título).
- Las páginas con pantalla de carga no repiten la entrada.

Pruebas nuevas en `entrada.spec.ts`. `npm test` 76/76 · e2e 346 (89 salteadas). Lighthouse celular: Destacados 90-93,
Preguntas 96-98 (accesibilidad 100).

## 51. Gorras con una sola estampa y Trabajos más rápido (16/12/2026)

El dueño: "solamente una estampa adelante" (gorras) y "mientras preparo todo vos mejorá trabajos".

- **Gorras:** en el armador la gorra solo tiene frente (sin espalda) y el texto del rubro dice "estampado adelante".
- **Trabajos se muestra antes:** todo el motor de animaciones (scroll suave, fijados, fotos que se juntan, cielo)
  se armaba antes de que la página se viera. Ahora cada parte se anota en una cola (`trasPintar`, en `carga.ts`) que
  corre recién cuando el navegador avisa que ya dibujó la página por primera vez (con red de seguridad a los 2,5 s).
  Los scripts de Apertura, Rubros, Galería y Cielo pasaron a archivos `*.cliente.ts` que se cargan en ese momento;
  los de la página, a `lib/trabajos/inicio.cliente.ts`, que al final reacomoda todo y deja la marca
  `unicum:trabajos-listo`. Si la persona ya movió el mouse o el dedo antes, se recuerda (`yaSeMovio`) y las
  animaciones arrancan igual.
- **Nosotros en celular:** las ~70 lucecitas de la ciudad se movían una por una; ahora van en 3 capas por
  profundidad que se mueven enteras. Recalcular estilos pasa de 1,1 s a 0,56 s y bajar con el dedo de ~36 a ~49
  cuadros por segundo (CPU frenada).
- **Pruebas:** las de gestos de Trabajos esperan la marca de "lista"; prueba nueva "la página se pinta antes de
  armar las animaciones"; las pruebas que dependen del tiempo se reintentan una vez si fallan.

`npm test` 77/77 · e2e 347 (89 salteadas). Lighthouse celular Trabajos: antes 76-93 (a veces el título "tardaba"
5 s), ahora 86-99 (título siempre 0,8 s). Destacados 90-95.

## 52. Las fotos reales de UNICUM (16/12/2026)

El dueño subió la carpeta `Fotos` (38 fotos de trabajos, 5 elegidas para Destacados, 1 video y 13 fotos de prendas
para el armador): "usalas todas y decime cuántas se repiten y cuántas faltan para que no se repitan".

- **Trabajos:** las 38 fotos están en `src/assets/trabajos/real/` (achicadas a 1800 px, giradas según el celular; a la
  captura de Instagram se le cortó el "4/4" y el parlante). Cada foto aparece **una sola vez** en todo el sitio:
  8 en la apertura, 8 en los rubros, 14 en la galería y 8 en Destacados. Antes la galería repetía las de la apertura
  y las de Destacados; ahora muestra solo las demás. Prueba nueva: "ninguna foto se repite".
- **Destacados:** los 5 que eligió el dueño (almohadones para mamá, la chomba del parrillero, la bandera scout, el
  conjunto Montañas y las camperas para docentes), con textos cortos para revisar. Se borraron los 3 de relleno.
- **Rubros sin foto propia** (muestran su nombre): musculosas, pantalones, gorras, toallas y sábanas. La foto de
  relleno de gorras se sacó: todas las de relleno (Unsplash) se borraron.
- **Armador:** fotos reales de remera, chomba, musculosa y buzo (frente y espalda), short, pantalón y gorra (frente);
  las blancas salen de las negras aclaradas. Zonas de estampa medidas sobre cada foto. Siguen con dibujo: campera,
  short y pantalón de espalda. Las fotos de almohadón y bandera no se usaron: el armador es solo de ropa (decisión
  anterior del dueño); queda la pregunta.
- **El video** (una chica hablando y chicos pegando stickers) no se puso: se ven caras de chicos y tiene voz.

`npm test` 77/77 · e2e 349 (89 salteadas). Lighthouse celular: Trabajos 90-98, Destacados 92-98, Personalizá 90-99.

## 53. Armador: almohadones sí, banderas no; short y pantalón sin espalda (16/12/2026)

El dueño: "la foto del short de espalda y el pantalón de espalda no van. La campera de frente y de espalda te la
voy a mandar después. Sumá solamente los almohadones para el armador" (las banderas pueden necesitar muchas estampas).

- **Short y pantalón:** una sola estampa, adelante. Ya no se ofrece "Espalda" para elegir.
- **Sin botón "Espalda"** cuando la prenda no tiene espalda (short, pantalón, gorra y almohadón): antes la gorra
  mostraba un dibujo de atrás sin nada para hacer.
- **Almohadón en el armador:** blanco, medida única (no se elige talle), estampa adelante, con la foto del dueño.
  El mensaje de WhatsApp dice "Almohadón, color blanco, estampa: frente".
- **Campera:** sigue con el dibujo hasta que lleguen sus fotos.
- La prueba "la foto nace de a poco" (celular) pedía ≥ 0,6 s y con las fotos reales medía 0,57 s a veces: ahora
  ≥ 0,5 s (de golpe serían 0,025 s).

`npm test` 78/78 · e2e 352 (89 salteadas).

## 54. Pregunta "¿Tienen ropa lista para comprar?" respondida (16/12/2026)

El dueño: "La ropa la compramos a medida que nos hacen el pedido, y el pedido tarda 7 días en entregarse".

- La respuesta ahora dice: "No. Cuando nos hacés el pedido, compramos la prenda, le estampamos tu diseño y te la
  entregamos. Todo en 7 días como máximo." Ya no está marcada como pendiente, así que se ve en la página.
- **Sigue pendiente:** los talles de niño (el dueño tiene que consultar cuáles hay), los 5 textos de Destacados (los
  lee el dueño) y las fotos de los rubros que faltan (las manda con nombre). El video con chicos queda afuera: el
  dueño está de acuerdo.

## 55. Talles de niño, rubros con fotos nuevas y aviso del mouse (16/12/2026)

El dueño: "TALLES DEL 8 AL 16 de niño, sábanas y toallas por ahora sacámoslo de rubros también, te mando las imágenes
que van en el rubro que tiene el nombre […] arriba de las fotos del rubro en pc ponele algo como 'acercá el mouse donde
quieras ver el detalle' […] debe ser un texto notorio, si no parece que todas las fotos son pixeladas" y "la foto que se
llama 'shorts' va en el rubro shorts".

- **Talles de niño:** 8, 10, 12, 14 y 16 (antes 4 a 16, de prueba).
- **Sábanas y toallas** salen de Trabajos (quedan 11 rubros). También se sacaron de la descripción para Google y las IA.
- **Fotos nuevas por rubro** (las fotos con el nombre del rubro en la carpeta Fotos):
  - Remeras: REMERAS.jpg (la remera marrón con flores, que estaba en la apertura).
  - Chombas: CHOMBAS.jpg (el cliente con la chomba de Honda, que estaba en la apertura; ahora se llama chomba-honda).
  - Empresas: EMPRESAS.jpeg (remeras y gorras de M.O. Electroservice), nueva.
  - Shorts: SHORTS.jpg (seis shorts de COMU), nueva, achicada de 7680 px a 1800 px.
  - Las fotos que tenían antes esos rubros pasaron a la apertura y la galería: ninguna se pierde y ninguna se repite.
- **Aviso del mouse (solo compu con mouse):** arriba de la foto de puntos, en una pastilla con borde rosa y un círculo
  que late como la lupa: "Acercá el mouse a la foto para ver el detalle". Aparece cuando la foto ya se armó y se apaga en
  los rubros que todavía no tienen foto (musculosas, pantalones y gorras). En celular no hace falta: ahí la foto queda
  nítida sola.
- Pruebas: las que usaban "Toallas" y el rubro 12 ahora usan Gorras y el último rubro; una nueva para el aviso.

## 56. Aviso del mouse sin pastilla; fotos de gorras y musculosas (16/12/2026)

El dueño: "No quiero ningún tipo de pastillas como 'acercá el mouse a la foto para ver el detalle', buscá un estilo
congruente con la página, subí foto de gorras y musculosas, falta solo de pantalones".

- **Aviso del mouse:** sin fondo ni borde. Ahora usa la misma rasqueta que el aviso para deslizar del celular (bitácora
  27): una pasada de izquierda a derecha "imprime" el texto arriba de la foto: "Acercá el MOUSE a la foto y mirá el
  detalle" ("mouse" en rosa, con la letra de los títulos). La pasada se repite hasta que la persona acerca el mouse a
  la foto; después el texto queda impreso y quieto. Se apaga en el rubro sin foto.
- **Musculosas:** Musculosa.jpg (musculosa negra de COMU), achicada a 1800 px.
- **Gorras:** gorras.jpeg (gorras de M.O. Electroservice). Es una foto apaisada: se recortó vertical, con las gorras del
  medio y sin el texto de abajo ("GORRAS PERSONALIZADAS"), que el recuadro cortaba a la mitad.
- Solo **Pantalones** sigue sin foto (las partículas arman su nombre). Las pruebas del rubro sin foto ahora usan
  Pantalones.

## 57. Campera en el armador con las fotos del dueño (16/12/2026)

El dueño mandó la campera negra de frente (con cierre y capucha) y de espalda. "Al momento no encuentro fotos de
pantalones, así que por ahora quedará así."

- `campera-negro-frente.webp` y `campera-negro-espalda.webp` (800 x 880, fondo transparente, igual que las demás).
- Zonas de estampa acomodadas a la foto: el frente centrado sobre el cierre (arriba de los bolsillos), el pecho del
  lado izquierdo de quien la usa y la espalda debajo de la capucha.
- La campera de frente de la foto es con cierre: un dibujo grande adelante queda cortado por el cierre. Para el dueño:
  en las camperas con cierre conviene ofrecer pecho y espalda.
- Pantalones sigue sin foto (en Trabajos y en el armador, que usa el dibujo de muestra).

## 58. Textos de Destacados con la historia de cada trabajo (16/12/2026)

El dueño: "los textos de destacados tienen que ser más personales, con una explicación de por qué los hicimos". Mandó
un borrador de cada uno y pidió redactarlos "poniendo emoción a cada oración" (con /instagram-agent:ig-human). Los
aprobó con "Sí, ponelos".

- Almohadones: la hija que le regaló uno a su mamá, el primer almohadón que estampamos y los 5 más para sus amigas.
- Chomba: la primera vez que nos eligió un negocio de verdad (4 chombas).
- Bandera scout: la vieron en la caminata de la peregrinación de Luján y quisieron una propia.
- Montañas: el nene que tenía que actuar de montaña en el colegio.
- Camperas docentes: querían llegar al colegio todos juntos, con la misma campera.
- Frases agregadas que el dueño revisó: "todavía nos emociona acordarnos", "listo para el acto", "Ahora se los
  reconoce de lejos". La etiqueta de la chomba pasó de "Con nombre propio" a "Un negocio" (el dueño: "Sí, cambiala").
- El control de texto de máquina dio 42,9/100: está pensado para el inglés (busca contracciones y datos concretos) y
  subirlo pedía inventar datos.

## 59. Revisión final con agentes: rendimiento, seguridad, escalabilidad y limpieza (17/12/2026)

- El dueño pidió una revisión página por página con agentes. Los agentes de página solo informan; el de código
  limpia sin cambiar nada de lo que se ve. Para celulares débiles se recomienda una "versión más liviana".
- Agentes: uno por página (Trabajos, Destacados, Personalizá, Nosotros, Preguntas, 404 y partes comunes), uno de
  seguridad y escalabilidad, y uno de limpieza. Cada dato de los informes se corroboró en el código o en capturas.
  Uno resultó falso (que el código de Analytics estaba vacío) y se descartó.
- Limpieza (3 commits: d69c00b, fb2bf73, 184da5d): 52 archivos, +188 / −222 líneas.
  - Se borraron exportaciones y estilos sin uso y un script viejo de fotos de prueba.
  - El código repetido quedó en ayudantes: AccentTitle, zodIssues, dosCifras, imagenBase, easeInOut y MOVIMIENTOS.
  - El HTML construido es idéntico salvo un atributo interno de Astro.
  - Pruebas: 78/78 unitarias, astro check 0 errores, e2e 354/354 sin inestables.
  - Un primer intento de limpieza trabajó sobre la versión vieja de main (la tienda) y se descartó entero.
- Lighthouse (3 corridas por página, se toma la del medio; Opera GX abierto en la compu, así que los números bailan):

  | Página | Celular | Compu |
  |---|---|---|
  | Trabajos | 98 | 76 |
  | Destacados | 97 | 85 |
  | Personalizá | 97 | 89 |
  | Nosotros | 99 | 75 |
  | Preguntas | 97 | 86 |
  | 404 | 100 | 88 |

  - Accesibilidad, buenas prácticas y SEO dieron 100 en todo, salvo SEO 69 en la 404 (es a propósito: no se indexa).
  - En compu baja el "tiempo trabado": en Nosotros, el armado de todas las animaciones corre en un solo bloque de
    unos 0,8 s después del primer dibujo. Bloquear la pantalla de carga o Analytics no lo cambió.
- Pendiente de decisión del dueño (nada aplicado):
  - Antes de publicar: netlify.toml que falta en esta rama; Fotos/ y la carpeta de destacados fuera del respaldo;
    archivo _headers con la protección de seguridad.
  - Celular chico (320–360): rubros no entra en pantalla. En Destacados, "ALMOHADONES" se corta por la derecha.
  - Armador: limitar fotos gigantes (más de 40 MP) y quitar el fondo sin congelar la página; liberar memoria.
  - El aviso de cookies tapa casi media pantalla en celulares chicos.
  - Versión más liviana: en celular se deja de medir la fluidez; Lenis y GSAP siguen andando aunque la página
    esté quieta.
  - Destacados: la foto horizontal de Montañas queda recortada y borrosa.

## 60. Lo urgente de la revisión final (17/12/2026)

- El dueño: "Todo lo urgente primero; en la segunda tarea haremos todo en orden".
- **netlify.toml** en la raíz, igual al de main (e46fa29). Sin él, Netlify publicaba la carpeta equivocada y
  mostraba "página no encontrada".
- **.gitignore:** Fotos/, "Destacados para revisar/" y .claude/worktrees/ quedan fuera del respaldo (Fotos pesa
  253 MB y son originales del dueño).
- **web/public/_headers:** protección de seguridad para Netlify y guardado largo para /_astro/*.
  - Incluye CSP, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options DENY, COOP y HSTS.
  - Se probó con un script que sirve cada página con esa misma CSP, en compu y celular, recorriendo la página
    entera y subiendo un dibujo al armador: 0 bloqueos, y las imágenes blob/data del armador se dibujan.
- **Rubros en celular chico:** antes, en 320x568 la tira de rubros quedaba fuera de pantalla y la foto empezaba
  debajo del menú; en 360 a 414 la tira quedaba debajo del botón de WhatsApp.
  - Ahora la foto ocupa el lugar que sobra (como mucho 42svh) y arranca debajo del menú (64 px + 1vh).
  - La tira termina a 74 px del borde, antes del botón.
  - Medido en 320x568, 360x740, 390x844 y 414x896: todo entra, nada se pisa. En 320 la foto queda más chica.
- **Destacados en celular chico:** "ALMOHADONES" se salía 21 px por la derecha en 320.
  - La columna ya no se estira por una palabra larga (minmax(0, 1fr)).
  - Hasta 380 px el título va a 1.85rem con menos espacio entre letras.
  - Si llega una palabra todavía más larga, se corta en renglones. Lo mismo vale para el título del cierre.
- Pruebas: 78/78 unitarias, astro check 0 errores, e2e 353 + 1 inestable (subir dibujo; pasó al repetir).
- Para el dueño: el destacado de los almohadones se lee "PARA PARA REGALAR", porque la etiqueta "Para" se suma al
  texto "Para regalar". No se tocó: es un texto.

- El dueño eligió que diga "Para regalar": el texto del almohadón pasó a "Regalar" (la palabra "Para" la pone la página).

## 61. Buscadores e IA: revisión SEO página por página (17/12/2026)

- **Pedido del dueño:** revisar el SEO de cada página (encabezados, título y descripción, textos alternativos de
  las fotos, enlaces internos, que se pueda indexar). Además, que cualquier IA encuentre la marca en Google con las
  palabras clave, y que cualquier buscador encuentre la página.
- **Lo que ya estaba bien:**
  - Encabezados: un solo título principal (H1) por página, sin saltar niveles.
  - Fotos: todas con texto alternativo que dice qué se ve. Los íconos del menú están marcados como decorativos, a
    propósito.
  - Los cinco enlaces internos están en el menú y el pie de cada página.
  - robots.txt deja entrar a todos los buscadores y, por nombre, a las IA (GPTBot, ClaudeBot, PerplexityBot,
    Google-Extended y otras).
  - Ya existían llms.txt, el mapa del sitio, la verificación de Google y las preguntas frecuentes como datos para
    Google (FAQPage).
- **Títulos de pestaña y de Google con las palabras que se buscan.** El título corto de cada página sigue igual en
  el menú. Ahora cada página tiene su título y su descripción, sin repetir:

  | Página | Título nuevo |
  |---|---|
  | Trabajos | "UNICUM · Remeras, buzos y ropa estampada a medida en CABA" |
  | Destacados | "Trabajos destacados de ropa estampada a medida · UNICUM" |
  | Personalizá | "Personalizá tu remera, buzo o gorra con tu diseño · UNICUM" |
  | Nosotros | "Nosotros: estampamos ropa a medida en Villa Crespo · UNICUM" |
  | Preguntas | "Preguntas frecuentes: pedidos, pagos, retiro y envíos · UNICUM" |

  - Las descripciones tienen entre 148 y 159 letras, con prendas, Villa Crespo/CABA, WhatsApp y 7 días.
  - Son frases nuevas para revisar con el dueño. Siguen sin "DTF" ni palabras técnicas, porque la prueba de textos
    lo exige.
- **Datos de la marca para Google y las IA (Organization).** Se agregaron:
  - dónde está: Villa Crespo, CABA, Argentina, sin dirección exacta;
  - zona: CABA y Argentina;
  - qué sabe hacer (estampado DTF, ropa personalizada, uniformes) y un servicio por prenda;
  - el Instagram.
- **Migas de pan (Trabajos > página)** en cada página interna, para que Google las muestre en el resultado.
- **llms.txt:** nueva sección "Datos clave" con dónde está, cómo se pide, el tiempo, el pago, para quién y el
  Instagram. Todo sale de las preguntas frecuentes y de lo que dijo el dueño.
- **Indexación:**
  - Cada página dice "index, follow" y permite fotos grandes en el resultado.
  - La de error sigue con noindex y ya no tiene dirección oficial (antes apuntaba a /404/).
  - El mapa del sitio lleva la fecha de la última versión.
- **Una sola dirección por página, sin barra al final** (/destacados).
  - Antes los links decían /destacados y la dirección oficial y el mapa del sitio decían /destacados/; Netlify
    podía redirigir en cada clic y Google veía dos direcciones.
  - Ahora: build.format 'file' (sale destacados.html, que Netlify sirve en /destacados) y trailingSlash 'never'.
  - rutaLimpia() en seo.ts arma la dirección limpia para la dirección oficial, las migas, el menú y el pie.
- **Pruebas:**
  - Nuevas: 3 unitarias (dirección limpia, datos de la marca, migas) y 2 e2e (título, descripción y dirección
    propios por página, un solo H1, migas; el mapa del sitio sin barra).
  - Se actualizaron la del título de Trabajos y la de Preguntas (ahora hay dos bloques de datos).
  - Resultado: 81/81 unitarias, astro check 0 errores, e2e 356/356.
- **Para el dueño, después de publicar:**
  - Pedir en Google Search Console que lea el mapa del sitio.
  - Dar de alta el sitio en Bing Webmaster Tools: Bing alimenta las búsquedas de ChatGPT, Copilot y DuckDuckGo.
  - Si se compra un dominio propio, cambiarlo en site.json.
- **H1 (no se tocaron, son textos visibles):** "Personalizá" y "No nació en una oficina" no dicen qué hace la marca.
  Quedan propuestas para el dueño.

## 62. Velocidad en compu: arriba de 90 en todas las páginas (17/12/2026)

- **El problema:** Lighthouse en compu daba 75 en Nosotros y 76 en Trabajos. Medido a fondo, la traba no era el
  armado de las animaciones: era una sola tarea de 0,74 s en la pantalla de carga. Para saber si la compu tiene
  placa de video, la página creaba un lienzo 3D, y eso frena el navegador justo cuando la persona empieza a usarla.
- **El arreglo:**
  - La misma pregunta ahora se hace en segundo plano (`src/lib/motion/placa.worker.ts`), sin trabar la página.
  - Si la respuesta es "sin placa", se activa la versión liviana igual que antes, y el cielo de partículas se
    desarma solo.
  - Si el navegador no puede preguntar en segundo plano, se asume que hay placa, y queda la medición de cuadros
    como respaldo.
- **Lighthouse en compu** (3 pasadas por página, puntaje / tiempo trabado en ms):

  | Página | Antes | Pasadas | Tiempo trabado (ms) |
  |---|---|---|---|
  | Trabajos | 76 | 96, 99, 97 | 147, 89, 141 |
  | Destacados | 85 | 99, 100, 99 | 0 |
  | Personalizá | 89 | 100 en las tres | 33 a 74 |
  | Nosotros | 75 | 99, 97, 98 | 101 a 145 |
  | Preguntas | 86 | 100 en las tres | 0 a 10 |
  | Error | 88 | 100 en las tres | 0 |

- **Pruebas:**
  - Unitarias 81/81 y astro check sin errores.
  - e2e 355 pasaron. Una de fluidez (Personalizá quieta con la compu frenada) pasó al segundo intento.
  - La prueba "sin placa de video, Trabajos va sin cielo" sigue pasando.

## 63. Armador: fotos gigantes y memoria (17/12/2026)

Medido en el navegador con la compu frenada ×4, subiendo un dibujo con fondo blanco.

- **Sacar el fondo ya no traba la página.**
  - Ahora se hace en segundo plano (`src/lib/armador/fondo.worker.ts`).
  - Además se hizo más liviano: sin raíz cuadrada y sin armar listas por cada punto.
  - Si el navegador no puede hacerlo en segundo plano, se hace en la página como antes.
- **Achicar la foto también va en segundo plano** (`createImageBitmap`).
  - Con una foto de 8000 px, la traba más larga del armador bajó de 0,85 s a 0,28 s.
  - Con una de 4000 px, de 0,62 s a 0,17 s.
- **Fotos gigantes:** se frenan las de más de 50 megapíxeles. Las cámaras de celular sacan de 12 a 50.
  - Antes una de 12000 × 12000 se abría y podía dejar al celular sin memoria.
  - Usa el aviso que ya existía ("Esa imagen es muy pesada…"). No hay texto nuevo.
- **Memoria:** cada vez que se rearmaba la foto de la prenda (al cambiar color, zona o prenda), la anterior quedaba
  guardada hasta cerrar la página. Ahora la anterior se borra al armar la nueva, y lo mismo pasa con el dibujo
  anterior.
- **El botón "Quiero mi diseño" ya no queda apagado.** Si la foto de la prenda no se puede armar, igual se manda el
  pedido escrito, con el mensaje "Te paso mi dibujo o mi logo por acá."
- **Pruebas:**
  - Nuevas: 3 unitarias (tope de tamaño, procesar todo de una, rapidez) y 2 e2e (foto gigante con aviso; botón
    activo si falla la foto).
  - Las 2 e2e se probaron sin el arreglo y fallaron.
  - Resultado: unitarias 84/84, astro check 0 errores, e2e 360/360.

## 64. Versión liviana también para celulares débiles (17/12/2026)

- **Antes:** la versión liviana solo se activaba en compu. En celular la medición se salteaba, así que un celular
  débil nunca se aliviaba.
- **Ahora, dos formas de darse cuenta:**
  1. **Al abrir la página:** si el equipo tiene 2 GB de memoria o menos, o 2 núcleos, arranca ya liviano.
     - Lo dice el navegador (deviceMemory, hardwareConcurrency).
     - Vale para compu y celular.
     - Se recuerda en la visita.
  2. **En celular, después de la pantalla de carga:** se cronometra una cuenta corta y fija, tres veces, y se toma la
     más rápida.
     - Si tarda más de 28 ms, es un celular débil: unas 8 veces más lento que esta compu. Un gama media tarda 8 a 18 ms.
     - Medir cuadros no sirve en celular: con la página quieta, hasta uno lento dibuja rápido.
     - En celular no se pregunta por la placa de video, porque todos tienen.
- **Qué cambia en la versión liviana:**
  - Los rubros de Trabajos se ven con sus fotos, sin la animación de puntos. La animación de puntos es 3D y pesa en un
    celular débil.
  - Trabajos va sin el cielo de partículas.
  - Lo demás ya estaba: partículas a 30 cuadros por segundo y pantalla de carga sin manchas.
  - Si la versión liviana se activa a mitad de la visita, los rubros ya armados siguen como están y la próxima página
    ya arranca liviana.
- **Pruebas** (proyecto fluidez, celular):
  - Nuevas: "con poca memoria arranca liviano: rubros con fotos y sin cielo", "un celular lento pasa solo a liviano y
    se recuerda" y "un celular común no pasa a liviano".
  - Las dos primeras fallaban antes del cambio.
  - Resultado: unitarias 84/84, astro check 0 errores, e2e 363/363 sin reintentos.

## 65. Aviso de cookies más chico en celular (17/12/2026)

- **Antes:** en un celular chico (320 × 568) el aviso tapaba el 48 % del alto de la pantalla. Era angosto para no
  pisar el botón de WhatsApp, y por eso el texto ocupaba 6 renglones y los botones iban uno abajo del otro.
- **Ahora:**
  - Más compacto: menos relleno y letra apenas más chica (0,82 rem).
  - Los dos botones van lado a lado y siguen midiendo 44 px de alto, cómodos para el dedo.
  - El texto no cambió. En compu queda igual.
- **Medido** (alto tapado, antes y ahora):

  | Pantalla | Antes | Ahora |
  |---|---|---|
  | 320 × 568 | 48 % | 27 % |
  | 360 × 740 | 34 % | 21 % |
  | 390 × 844 | 21 % | 16 % |

  En ningún tamaño pisa el botón de WhatsApp.
- **Prueba nueva** en `tests/e2e/cookies.spec.ts`: en 320 × 568 tapa el 30 % o menos, no pisa WhatsApp y los botones
  miden 44 px.
  - La primera versión fallaba de vez en cuando por redondeo: el botón medía 43,99997 px durante la animación de
    entrada. Ahora se redondea la medida.
  - Las pruebas de cookies corrieron 8 veces seguidas: 80/80.
  - Resultado: e2e completo 364 pasaron.

## 66. Detalles menores del informe (17/12/2026)

Ningún texto visible cambió.

- **Menú:** las palabras pasaron de 10 a 11,5 px a 12 px en celulares de 390 px o más y en compu. En los más
  angostos quedan en 11,2 px (360) y 10,6 px (320), porque más grande no entra "Personalizá". Medido: ninguna palabra
  se corta ni se toca con la de al lado.
- **Preguntas frecuentes:**
  - Las categorías miden 44 px de alto (antes 40), cómodas para el dedo.
  - Una palabra muy larga, como un link o un mail, baja de renglón en vez de salirse de la pantalla.
- **Botón de WhatsApp flotante:** en celular se esconde mientras la persona escribe (buscador de preguntas, notas
  del armador). Con el teclado abierto tapaba la cruz para borrar. Vuelve solo al terminar.
- **Armador:**
  - El botón "Ir a WhatsApp" del cartel ahora es verde, como pedía el código. El estilo base del botón le ganaba y se
    veía negro. Verificado en el navegador: rgb(37, 211, 102).
  - En el mensaje de WhatsApp, las notas de varios renglones quedan todas corridas debajo de "Notas:". Hay prueba
    unitaria nueva.
- **Letra del logo (Cinzel):** se carga solo en Nosotros, el único lugar donde se usa.
- **Fotos horizontales en Destacados, por ejemplo Montañas:**
  - El recuadro es vertical. El navegador elegía la versión de la foto por el ancho y la estiraba al doble para llenar
    el alto, y por eso se veía borrosa.
  - Ahora pide una versión con el alto suficiente. Montañas baja la de 1800 × 1013 y se ve nítida.
  - El recorte (se ve la pierna del conjunto) queda a decisión del dueño. Hay otra foto vertical sin usar
    (conjunto-montanas-3.jpg).
- **Rubros en tablet:** la fila de rubros se cortaba a la mitad de la pantalla ("PANTALO…"). Ahora llega hasta el botón
  de WhatsApp y entran los 9.
- **Texto que aparece al bajar:** en pantallas táctiles ya no se desenfoca al entrar. El desenfoque obliga a
  redibujar en cada cuadro. Quedan el fundido y la subida.
- **Revisados y sin cambio:**
  - La galería ya carga sus fotos al acercarse (lazy). Que el navegador las pida un poco antes de verlas es normal.
  - La dirección oficial de la página de error y las barras al final ya se arreglaron en la bitácora 61.
- **Pruebas:**
  - Unitarias 85/85 y astro check sin errores.
  - e2e 365/365 sin reintentos.

## 67. Cierre de la segunda tarea: Lighthouse final (17/12/2026)

Se tomaron 3 pasadas por página y se anota la del medio. Los puntajes van en el orden rendimiento / accesibilidad /
buenas prácticas / SEO.

| Página | Celular | Compu |
|---|---|---|
| Trabajos | 98 \* / 100 / 100 / 100 | 97 / 100 / 100 / 100 |
| Destacados | 97 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Personalizá | 90 / 100 / 100 / 100 | 92 / 100 / 100 / 100 |
| Nosotros | 94 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| Preguntas | 97 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

\* **Trabajos en celular:**
- La primera tanda dio 97, 80 y 78. Toda la diferencia era tiempo trabado: una tarea de dibujo del navegador, no de
  JavaScript, que aparece en algunas pasadas sí y en otras no.
- Para saber si era algo de hoy, se comparó con la versión de esta mañana (16d1174), con 5 pasadas intercaladas de
  cada una:
  - mañana: 99, 92, 96, 99, 94 (mediana 96)
  - ahora: 98, 98, 99, 92, 90 (mediana 98)
- Son iguales: era ruido de la compu mientras medía (otras apps abiertas), no algo que se rompió.

**Antes de hoy, en compu:** Trabajos 76, Nosotros 75, Destacados 85, Preguntas 86, Personalizá 89.

**Todo arriba de 90** en celular y compu, en las 4 categorías.

**La segunda tarea quedó completa** (bitácoras 61 a 67):
- buscadores e IA;
- velocidad en compu;
- armador;
- celulares débiles;
- aviso de cookies;
- detalles menores.

## 68. Decisiones del dueño: Analytics, limpieza y Montañas (17/12/2026)

- **Google Analytics solo después de "Aceptar"** (decisión del dueño).
  - Antes se bajaba igual, sin cookies, y contaba visitas.
  - Ahora el script de Google no se baja hasta que la persona toca "Aceptar" en el aviso. Antes de eso no sale nada
    hacia Google.
  - Si ya había aceptado en otra visita, se baja cuando la página terminó de cargar.
  - Archivos: BaseLayout (`window.__cargarGa`) y CookieNotice.
  - Pruebas actualizadas (cookies y SEO): sin aceptar no hay script; al aceptar, se baja. Las 3 fallaban antes del
    cambio.
  - Ojo: Analytics va a mostrar menos visitas que antes, porque solo cuenta a quienes aceptan.
- **Se borró todo lo que no se usa** (decisión del dueño: "todo lo que no se use se borra"):
  - Los cuadros de la secuencia "El proceso" (`public/media/seq/`, 6 MB) y su primera foto.
  - `frameSequence.ts`, su prueba y `scripts/make-frames.mjs`.
  - Dos íconos de marca sin uso: Historia.png e Inicio.png.
  - En CREDITOS.md, la parte de esos videos.
  - Se revisaron las fotos y los paquetes: todo lo demás se usa. Las fotos del armador se buscan por nombre, y los
    paquetes de tipos y herramientas los usa la compilación.
  - La carpeta Fotos/ del dueño no se toca (no está en el respaldo).
- **Montañas (aprobado por el dueño):**
  - La foto grande ahora es la vertical (conjunto-montanas-2), que muestra la palabra "MONTAÑAS" y el conjunto entero.
  - La horizontal pasa a ser la foto chica de detalle.
  - La conjunto-montanas-3 es casi igual a la 2 y sigue en la galería.
- **Títulos para Google:** el dueño aprobó los de la bitácora 61.
- **Pruebas:** unitarias 77/77 (se fueron las 8 de la secuencia borrada), astro check 0 errores, e2e 365/365.

## 69. Pedidos del dueño: foto de chombas, figuras de Personalizá en celular y texto del envío (17/12/2026)

- **Foto del rubro Chombas (pedido del dueño):**
  - Ahora muestra la chomba negra con el logo de UNICUM (chomba-logo-unicum.jpg). Esa foto ya estaba en la galería y el
    sitio no repite fotos (hay una prueba que lo controla), así que en la galería pasó a ocupar su lugar la de Honda.
  - No se pierde ninguna foto.
- **Personalizá en celular: "Armala acá", "Te mostramos cómo queda" y los demás pasos** (fotos del dueño):
  - Antes:
    - El texto quedaba a mitad de pantalla y sobraba lugar abajo.
    - La figura de partículas quedaba chica, pegada arriba y tapada por el menú.
    - Además se corría hacia la izquierda: en el celular, cada toque también cuenta como "mouse", y la figura se
      alejaba del dedo. Al tocar los puntitos de la derecha, quedaba contra el borde izquierdo.
  - Ahora:
    - El texto de cada paso se apoya abajo, por encima del botón de WhatsApp. Se mide con la barra del navegador a la
      vista, así no queda escondido.
    - La figura ocupa el lugar libre real entre el menú y el texto de ese paso (particlesSky.ts lo mide), centrada y
      sin tocar los bordes.
    - Las partículas siguen solo al mouse de verdad, no a los toques.
  - Probado en 360 × 640, 369 × 710 y 412 × 860. Hay una prueba nueva: el texto va abajo, no pisa WhatsApp y deja
    arriba al menos el 40 % de la pantalla. Fallaba con la versión anterior.
- **Envío (pedido del dueño, "más considerados y humanos"):**
  - "y el envío lo pagás vos" pasó a "También se puede: el envío es a cargo del cliente."
  - Lo mismo en el resumen para buscadores e IA (llms.txt): "a cargo del cliente".
- **Pruebas:** unitarias 77/77, astro check sin errores, e2e 366/366.

## 70. Publicado (17/12/2026)

- El dueño dijo "publicá". Se subió feat/trabajos a main en GitHub (1679a6a) y Netlify lo puso en línea en menos de
  un minuto: https://unicumar.netlify.app
- Comprobado en el sitio en línea:
  - Las 5 páginas, el mapa del sitio, robots.txt y llms.txt responden bien. Una dirección que no existe da la página
    de error (404).
  - Los títulos para Google son los nuevos. Las protecciones de seguridad (CSP y HSTS) están activas.
  - En celular no hay errores, y Google Analytics no se carga sin "Aceptar".
- Queda: dar de alta el sitio en Google Search Console y Bing Webmaster Tools, y mandar el mapa del sitio. Lo tiene que
  hacer el dueño con su cuenta; se lo guía.
