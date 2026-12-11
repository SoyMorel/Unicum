# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Empresas y marcas** (confirmado por el dueño, 2026-12-11): necesitan remeras, gorras, chombas, buzos, regalos u
  objetos con su logo para su equipo, sus clientes o un evento. Llegan buscando a alguien confiable que lo resuelva
  bien y rápido.
- **Personas con su idea** (confirmado): particulares que traen su propio diseño y quieren una prenda única, hecha
  con calidad. Llegan desde Instagram o un link compartido, casi siempre desde el celular.

Los fans de shows y las bandas ya no son el público principal.

## Product Purpose

Sitio informativo (no tienda) de UNICUM. Muestra todo lo que la marca estampa —fotos del equipo, de los trabajos y
videos del proceso— para que la persona o la empresa **consulte por WhatsApp** cómo armar su prenda o pida
presupuesto. Éxito = más consultas por WhatsApp de clientes nuevos, sobre todo empresas.

## Positioning

Nació del barrio y del mundo de los shows: "merch a la altura del solo de tu banda favorita", con estampado DTF propio,
algodón premium 24.1 y cuidado de cada detalle hecho a mano. Hoy trabaja **solo por encargo** (no saca ediciones
propias). Lo que otro taller no puede copiar: la historia y la mística de origen, y el trato directo por WhatsApp.

## Operating Context

- Todo pedido se habla por WhatsApp (5491131514981). No hay pago online, ni carrito, ni precios publicados.
- Personalizá (`/personalizado`): armador que manda el diseño elegido directo a WhatsApp.
- Entrega en 7 días aprox.; pago por transferencia o tarjeta, coordinado por el chat.

## Capabilities and Constraints

- Astro estático, sin base de datos; contenido en JSON (`web/src/content/trabajos/`, `web/src/data/`).
- Rubros: remeras, gorras, chombas, empresas, almohadones, banderas (ampliable).
- Reglas de oro del dueño: seguridad, escalabilidad y el mayor puntaje posible de Lighthouse en todos los
  dispositivos (celular Performance ≥ 90).
- Sin precios por ahora (decisión del dueño).
- Diseño y plan: `docs/superpowers/specs/2026-12-11-trabajos-design.md`, `docs/superpowers/plans/2026-12-11-trabajos.md`;
  bitácora: `docs/trabajos/BITACORA.md`.

## Brand Commitments

- Nombre: UNICUM. Lema: "Diseño. Exclusividad. Identidad."
- Voz: rioplatense, cercana, con manija ("Nivel Unicum", "Traenos tu idea", "No escatimamos").
- El dueño pidió mantener la paleta y el estilo actuales (fondo casi negro, violeta, azul, magenta, degradé de
  marca, estética glass; fuentes Bebas Neue, Artifika, Cinzel, Roboto) y, a la vez, una página Trabajos "realmente
  única": animación pura con video al hacer scroll, estilo de las presentaciones de Apple, sin páginas de referencia.

## Evidence on Hand

- Historia de marca real en `web/src/data/pages/nosotros.json`.
- El dueño **va a pasar nombres reales de clientes/trabajos** para los destacados (confirmado). Hasta entonces los
  destacados `show`, `club`, `taller` son relleno inventado y no se deben presentar como reales al publicar.
- Fotos y videos reales: pendientes. Hoy hay relleno de Unsplash/Pexels (`web/src/content/trabajos/CREDITOS.md`).
- No hay testimonios, cifras ni prensa: no inventarlos.

## Product Principles

1. Todo camino termina en WhatsApp, con el mensaje ya escrito según lo que la persona estaba mirando.
2. Mostrar, no prometer: el trabajo real (fotos, video del proceso) es el argumento.
3. Hablarle a la empresa sin perder la voz de barrio de la marca.
4. Rápido en cualquier celular: la animación nunca puede costar el puntaje ni trabar el scroll.

## Accessibility & Inclusion

Todo el contenido se lee sin JavaScript y con "reducir movimiento" (sin pin ni scrub, videos sin autoplay).
Objetivo Lighthouse Accesibilidad ≥ 95.
