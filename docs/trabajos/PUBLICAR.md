# Cómo publicar la página Trabajos (cuando el dueño lo decida)

> Hoy **nada está publicado**. Todo está en la rama `feat/trabajos` de esta compu. Publicar cuesta créditos de
> Netlify, así que se hace **una sola vez** y solo cuando el dueño lo pide.

## 1. Antes de publicar (checklist)

- [ ] Fotos y videos reales en `web/src/assets/trabajos/` y `web/public/media/`, cargados en los archivos de datos:
  `web/src/content/trabajos/rubros/*.json`, `destacados/*.json` y `galeria.json`.
- [ ] Borrar las fotos de relleno que ya no se usen (`web/src/assets/trabajos/relleno/`) y actualizar `CREDITOS.md`.
- [ ] Textos revisados por el dueño: `web/src/data/pages/trabajos.json` y el `texto` de cada rubro.
- [ ] Todo en verde, desde `web/`:
  - `npm run check`: 0 errores.
  - `npm test`: 50 pruebas.
  - `npm run test:e2e`: 120 pruebas.
- [ ] Lighthouse en celular sobre `npm run build && npm run preview`: Performance ≥ 90, Accesibilidad ≥ 95,
  Buenas prácticas ≥ 95, SEO 100. Anotar el resultado en la bitácora.

## 2. Encabezados de seguridad (archivo `web/public/_headers`)

Crear este archivo **recién al publicar**. Netlify lo lee solo, igual que `_redirects`.

```
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  X-Frame-Options: DENY
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com; img-src 'self' data: blob: https://*.google-analytics.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
```

Por qué cada parte:
- **`'unsafe-inline'` en `script-src`:** el sitio tiene scripts cortos dentro del HTML. Son todos propios: datos para
  Google, Google Analytics, y los que eligen si la Apertura y los rubros arrancan animados. Nada de lo que escribe el
  visitante entra al HTML, así que el riesgo es bajo.
  - Mejora futura: reemplazarlo por los hashes de cada script.
- **`img-src data: blob:`:** la foto real de cada rubro usa una máscara generada en el navegador (`data:`).
- **`/_astro/*`:** los archivos llevan un código en el nombre y cambian en cada versión. Se puede agregar un bloque
  con `Cache-Control: public, max-age=31536000, immutable`.

**Después de publicar,** abrir la página con las herramientas del navegador y confirmar que la consola no muestra
errores de "Content Security Policy". Si aparece uno, agregar ese dominio en la línea correspondiente.

## 3. Redirecciones (ya hechas)

`web/public/_redirects` lleva las páginas viejas de productos (`/p/...`) a Trabajos con un 301, para no perder lo que
Google ya guardó.

## 4. Publicar

1. Unir la rama `feat/trabajos` con `main`. Se hace solo con el OK del dueño.
2. `git push`. Netlify arma el sitio solo en https://unicumar.netlify.app; esto gasta créditos.
3. Revisar en el celular:
   - Trabajos: la ruedita o el dedo pasa los rubros de a uno, la foto se arma y los botones abren WhatsApp con el
     mensaje.
   - Personalizá, Nosotros y Preguntas frecuentes siguen funcionando.
4. En Google Search Console, pedir que vuelva a leer `/` (el mapa del sitio ya está).
