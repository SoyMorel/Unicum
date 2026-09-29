# UNICUM — Rediseño en Astro (documento de diseño)

Fecha: 2026-09-29 · Estado: borrador para revisión

## 1. Objetivo

Pasar el sitio actual (una sola página con secciones, HTML/CSS/JS a mano) a un sitio de varias páginas en Astro, con:

- un **Shop** como página de inicio, con carrito que termina en un **mensaje de WhatsApp** (no es e-commerce, no hay pago online);
- una página **Personalizá** con un armador de prenda y botón **"Quiero mi diseño"** (sin subir archivos: el cliente manda el PNG por el chat);
- páginas **Nosotros** y **Preguntas frecuentes** con animaciones de scroll estilo Apple;
- **rendimiento** como prioridad;
- una base que sirva de **template** y permita, en el próximo proyecto, sumar un **panel de pedidos y stock** sin rehacer el sitio.

Se mantienen la paleta (violeta `#3d0066`, azul `#0022ff`, magenta `#ff0066`, degradé del preloader), las fuentes (Bebas Neue, Artifika, Roboto) y la estética glass del sitio actual.

### Restricciones

- Por ahora **solo en localhost**. No se publica en Netlify/Vercel ni se conecta ningún repositorio hasta que el dueño lo pida.
- El sitio actual (carpeta raíz) **no se modifica**. El proyecto nuevo vive en `web/`.
- Número de WhatsApp: `5491131514981` (el del sitio actual), configurable en un solo archivo.

### Criterios de éxito

- Agregar productos de varias páginas al carrito y que el botón genere el mensaje de WhatsApp correcto (ítems, variantes, cantidades, precios, total).
- "Quiero mi diseño" genera su propio mensaje con lo elegido en el armador.
- Lighthouse en celular: **Performance ≥ 90**, Accesibilidad ≥ 90.
- Cambiar un precio, un producto o una pregunta frecuente se hace editando **un solo archivo de datos**.

## 2. Tecnología

| Pieza | Elección | Por qué |
|---|---|---|
| Framework | **Astro** (última versión estable) | HTML estático, 0 JS por defecto, optimización de imágenes incluida, componentes y layouts compartidos. |
| Interactividad | **React** como "islas" (`@astrojs/react`) | Solo donde hace falta: card de producto, carrito, armador. |
| Estado del carrito | **nanostores** + `@nanostores/persistent` | Estado compartido entre islas y páginas, guardado en `localStorage`. Muy liviano. |
| Animaciones | **GSAP + ScrollTrigger** | Estándar para scroll estilo Apple (pin, scrub, timelines). |
| Scroll suave | **Lenis** | Scroll con inercia, integrado con ScrollTrigger. |
| Validación de datos | Content collections de Astro (esquemas **zod**) | Si un dato está mal cargado, avisa al construir en vez de romper la página. |
| Tests | **Vitest** (lógica) + **Playwright** (navegador real) | Ver sección 10. |

## 3. Mapa del sitio

| Página | Ruta | Contenido |
|---|---|---|
| Shop (inicio) | `/` | Filtros por tipo de prenda + un título y un carrusel por edición. |
| Nosotros | `/nosotros` | Historia en capítulos sobre video de fondo manejado por scroll. |
| Personalizá | `/personalizado` | Misma estética que Nosotros: 3 pasos en capítulos + armador + "Quiero mi diseño". |
| Preguntas frecuentes | `/preguntas-frecuentes` | Acordeón animado, sin video. |

Elementos globales (en el layout compartido): menú lateral glass (links a las 4 páginas), ícono de carrito con contador + panel lateral del carrito, botón flotante de WhatsApp, fondo degradé, preloader.

Las páginas "Colecciones" y "Gallery.html" desaparecen: el Shop las reemplaza.

## 4. Estructura del proyecto

```
web/
  src/
    layouts/BaseLayout.astro        # <head>, fuentes, nav, carrito, WhatsApp, fondo, preloader
    components/
      Nav.astro
      Background.astro
      Preloader.astro
      WhatsAppFloat.astro
      shop/Filters.tsx              # isla React
      shop/EditionCarousel.astro
      shop/ProductCard.tsx          # isla React
      cart/CartButton.tsx           # isla React
      cart/CartDrawer.tsx           # isla React
      custom/CustomBuilder.tsx      # isla React (armador)
      custom/GarmentPreview.tsx     # silueta SVG que cambia de color
      story/ScrollVideo.astro       # video de fondo manejado por scroll
      story/Chapter.astro           # bloque de texto que entra/sale con scroll
      faq/Accordion.astro
    content/                        # datos (lo que mañana edita el panel)
      editions/*.json
      products/<edicion>.json
      faq.json
    data/
      pricing.json                  # lista de precios por tipo de prenda
      site.json                     # WhatsApp, textos globales
      options.json                  # tipos de prenda, colores, talles, zonas de estampa
    lib/
      pricing.ts                    # cálculo de precio
      stock.ts                      # disponibilidad de variantes
      cart/store.ts                 # estado del carrito (nanostores)
      order/types.ts                # forma del pedido
      order/buildMessage.ts         # arma el texto de WhatsApp
      order/channels/whatsapp.ts    # "canal de envío" actual
      motion/                       # setup de Lenis + GSAP, helpers de animación
    pages/
      index.astro
      nosotros.astro
      personalizado.astro
      preguntas-frecuentes.astro
    styles/tokens.css               # colores, fuentes, espaciados, radios, sombras
    assets/products/<edicion>/*.png # fotos originales (Astro genera versiones livianas)
  public/video/                     # videos ya comprimidos
  tests/                            # Vitest + Playwright
```

Cada archivo tiene una sola responsabilidad. La lógica (precio, stock, carrito, mensaje) es TypeScript puro, sin React, así se testea sola y el panel futuro puede reutilizarla.

## 5. Modelo de datos

La misma forma se va a usar después en la base de datos del panel.

### Edición
```ts
{
  slug: "scaloneta",
  name: "Edición Scaloneta",
  tagline: "De las malas aprendimos, con la tercera nos consagramos.",
  description: string,
  order: number,          // orden en el Shop
  visible: boolean
}
```

### Producto (uno por foto)
```ts
{
  id: "scaloneta-05",
  edition: "scaloneta",
  name: "Dibu Dibu",
  garment: "remera",      // remera | buzo | musculosa | conjunto | body | ...
  images: ["scaloneta/5.png"],   // la primera es la principal
  colors: ["negro", "blanco"],   // si falta: los colores por defecto de la prenda
  sizes: ["S","M","L","XL","XXL"], // si falta: los talles por defecto de la prenda
  variants?: [ { color: "negro", size: "M", stock: 5 } ],  // opcional
  priceOverride?: number, // opcional; hoy no se usa
  badges?: ["nuevo"],     // opcional, preparado para después
  visible: boolean
}
```

### Lista de precios (`pricing.json`)
```json
{
  "remera":   { "base": 0, "special": { "XXL": 0, "XXXL": 0 } },
  "buzo":     { "base": 0, "special": { "XXL": 0, "XXXL": 0 } },
  "conjunto": { "base": 0 }
}
```
Precio de un ítem = `priceOverride` → si no, precio especial del talle → si no, `base` de la prenda.

### Opciones (`options.json`)
Tipos de prenda (con etiqueta para el filtro: "Remeras", "Buzos"…), colores disponibles (nombre + color para el punto de color), talles por prenda (incluye talles de bebé/niño para la edición Mini), zonas de estampa (frente, espalda, pecho chico, manga).

### Stock
- Si un producto **no tiene `variants`**, todas sus combinaciones color × talle se consideran disponibles.
- Si tiene `variants`, una combinación con `stock: 0` o que no figura se muestra tachada y no se puede elegir.
- Si ninguna variante tiene stock, la card muestra "Sin stock" y el botón se desactiva.

### Valores provisorios
Los precios arrancan en `0` y todo producto con nombre propuesto por mí queda marcado (`"draft": true`). Mientras haya datos provisorios, el Shop muestra un aviso visible **solo en localhost** ("Hay N productos con datos provisorios") y el precio se muestra como "$ —". Nada provisorio puede pasar desapercibido.

Los nombres y tipos de prenda iniciales se proponen mirando cada foto. El dueño los corrige.

## 6. Carrito y pedidos

### Forma del pedido (contrato para el panel futuro)
```ts
type OrderItem = {
  productId: string; name: string; edition: string;
  garment: string; color: string; size: string;
  qty: number; unitPrice: number;
};

type Order =
  | { kind: "catalog"; createdAt: string; items: OrderItem[]; total: number }
  | { kind: "custom";  createdAt: string; garment: string; color: string;
      size: string; zones: string[]; notes?: string };
```

### Canal de envío
```ts
interface OrderChannel { send(order: Order): Promise<void> }
```
- Hoy: `whatsappChannel` arma el texto con `buildMessage(order)` y abre `https://wa.me/<número>?text=<mensaje>`.
- Mañana: un canal que primero guarda el pedido en la base de datos (para el panel) y después abre WhatsApp. El resto del sitio no cambia.

### Carrito
- Ítem = producto + color + talle. Agregar el mismo ítem suma cantidad.
- Se guarda en el navegador y se comparte entre páginas y pestañas.
- Panel lateral: lista de ítems (foto, nombre, variante, cantidad editable, subtotal), total estimado, botón "Consultar por WhatsApp" y "Vaciar".
- Si un producto guardado dejó de existir o cambió de precio, se actualiza al abrir el sitio (los precios se leen siempre de los datos actuales).

### Mensajes
Catálogo:
```
Hola Unicum! Quiero consultar por:
• Dibu Dibu (Ed. Scaloneta), remera negra, talle M ×2, $30.000
• Indio 1949 (Ed. Eterno), buzo gris, talle L ×1, $25.000
Total estimado: $55.000
```
Personalizado:
```
Hola Unicum! Quiero mi diseño personalizado:
Buzo negro, talle L, estampa: frente + espalda.
Te paso mi diseño en PNG por acá.
```
Si hay precios en 0 (provisorios), se omiten los montos y el total en el mensaje.

## 7. Páginas en detalle

### Shop (`/`)
- **Filtros** arriba: "Todo" + un botón por tipo de prenda que exista en los datos. El filtro elegido queda en la URL (`/?prenda=buzo`) para poder compartirlo.
- **Por edición**: título (Bebas Neue, entra con el scroll) + carrusel horizontal (scroll-snap nativo, arrastre con dedo/mouse, flechas en escritorio). Una edición sin productos para el filtro elegido se oculta.
- **Card de producto**:
  - Escritorio (`hover: hover`): la foto sola; al pasar el mouse **o al enfocarla con el teclado** se despliega la card con color, talle, cantidad, precio y "Agregar al carrito".
  - Celular (sin hover): la card **siempre abierta**.
- Al agregar: el contador del carrito hace una animación corta y aparece un aviso "Agregado".
- Imágenes: versiones AVIF/WebP en varios tamaños generadas por Astro. Carga diferida para lo que está fuera de pantalla, y las primeras fotos visibles con prioridad.

### Nosotros (`/nosotros`)
- Video fijo de fondo con overlay oscuro y degradé de la marca. Su avance depende del scroll (scrub).
- Texto de "Nuestra historia" y "¿Qué nos hace distintos?" en capítulos. Cada uno entra y sale con blur, desplazamiento y opacidad atados al scroll.
- Video provisorio: `SCALONETA.mp4`.

### Personalizá (`/personalizado`)
- Misma estructura visual que Nosotros (video provisorio `SCALONETA.mp4`).
- Capítulos: los 3 pasos (tu idea en PNG en tamaño real · tu prenda y color · pago y entrega en 7 días).
- **Armador** (isla React): prenda → color → talle → zonas de estampa (varias). Vista previa: silueta SVG de la prenda que cambia de color y resalta las zonas elegidas. Botón "Quiero mi diseño" → canal de envío con `kind: "custom"`.

### Preguntas frecuentes (`/preguntas-frecuentes`)
- Acordeón (`<details>` nativo, mejorado con animación de altura), entradas escalonadas al scrollear, scroll suave.
- Contenido en `faq.json`. Arranca con preguntas base provisorias (talles, envíos, tiempos, pagos, cuidado, diseños personalizados) basadas en lo que ya dice el sitio. El dueño las revisa.

## 8. Animación y movimiento

- Lenis + GSAP se inicializan una sola vez en el layout y solo cargan en páginas que los usan (en el Shop, solo lo mínimo para las entradas).
- **Video con scroll**: el video se recodifica con un fotograma clave en cada cuadro (necesario para que retroceder y avanzar sea fluido), sin audio. Dos versiones: 1080p para escritorio y 720p para celular. Tiene una imagen de portada que se ve mientras carga. Si en celulares de gama baja el scrub traba, se usa la alternativa: secuencia de imágenes WebP dibujadas en un `<canvas>`.
- **`prefers-reduced-motion`**: sin scrub ni blur; el texto aparece con un fundido simple y el video queda como imagen fija.
- Se mantienen el preloader con las letras UNICUM y su degradé animado, pero:
  - se oculta apenas la página está lista (sin espera fija de 2 s);
  - solo aparece en la primera visita de la sesión.
- Fondo: mismo degradé violeta/azul/magenta, pero renderizado como imagen/gradiente estático con movimiento suave de `transform` (sin `filter: blur` animado, que es lo que hoy consume GPU).

## 9. Rendimiento

- Presupuesto: JS del Shop ≤ ~120 KB comprimido (React + islas + carrito); Nosotros/Personalizá ≤ ~80 KB extra por GSAP/Lenis; LCP en celular < 2,5 s.
- Imágenes: originales PNG en `src/assets`, servidas como AVIF/WebP con `srcset`. Se espera bajar de ~100 MB a unos pocos MB en total.
- Fuentes: Google Fonts con `display=swap` y solo los pesos usados. Se puede pasar a fuentes locales si Lighthouse lo pide.
- Islas React con `client:visible` (se activan al entrar en pantalla), salvo el carrito (`client:idle`).
- El logo de 9,8 MB (`Logo2.png`) no se usa en el sitio nuevo. El logo del menú se optimiza.

## 10. Pruebas

- **Vitest** (lógica pura): cálculo de precio (base, talle especial, override), disponibilidad de stock, operaciones del carrito (agregar, sumar, quitar, vaciar), armado de ambos mensajes de WhatsApp (incluido el caso con precios provisorios).
- **Playwright** (navegador real):
  - filtrar por prenda oculta y muestra ediciones;
  - agregar 2 productos desde el Shop, pasar a otra página, el contador se mantiene, el link de WhatsApp contiene el mensaje esperado;
  - el armador genera el link "Quiero mi diseño" correcto;
  - en tamaño celular la card está siempre abierta;
  - capturas de pantalla de cada página en escritorio y celular para revisión visual.
- **Lighthouse** en celular para cada página.

## 11. Fases de implementación

1. **Base**: proyecto Astro en `web/`, tokens de diseño, layout (nav, fondo, preloader, WhatsApp), migración de fotos a `src/assets`, datos (ediciones, productos propuestos, precios, opciones).
2. **Shop + carrito**: filtros, carruseles, card, carrito, canal WhatsApp.
3. **Personalizá**: capítulos + armador + "Quiero mi diseño".
4. **Nosotros + Preguntas frecuentes**: video con scroll, capítulos, acordeón.
5. **Pulido**: accesibilidad, Lighthouse, pruebas en celular, capturas.

## 12. Fuera de alcance (por ahora)

- Pago online, cuentas de usuario, subida de archivos.
- Panel de pedidos/stock y base de datos (próximo proyecto; este diseño deja el contrato listo).
- Publicación (Netlify/Vercel), dominio, analítica.

## 13. Lo que tiene que completar el dueño

- Precios reales por tipo de prenda y cuáles son los "talles especiales".
- Colores y talles disponibles por prenda.
- Corrección de nombres y tipos de prenda propuestos.
- Textos de preguntas frecuentes.
- Videos definitivos para Nosotros y Personalizá (hoy: `SCALONETA.mp4`).
