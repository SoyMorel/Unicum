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
