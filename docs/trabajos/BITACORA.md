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
