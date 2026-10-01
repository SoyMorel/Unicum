# UNICUM — sitio web

Tienda de UNICUM hecha con [Astro](https://docs.astro.build). No cobra online: el carrito arma un mensaje y lo manda por WhatsApp.

## Verlo en tu compu

En la terminal de VS Code, una línea por vez:

```
cd web
npm.cmd run dev
```

Después abrí http://localhost:4321. Para apagarlo, apretá `Ctrl + C` en la terminal.

## Dónde se cambia cada cosa

| Qué | Archivo |
| :-- | :-- |
| Productos (prenda, colores, fotos) | `src/content/products/<edición>.json` |
| Ediciones (nombre, frase y descripción) | `src/content/editions/<edición>.json` |
| Fotos de productos | `src/assets/products/<edición>/` |
| Precios por prenda (y talles especiales) | `src/data/pricing.json` |
| Prendas, colores, talles y zonas de estampa | `src/data/options.json` |
| Número de WhatsApp y saludo del mensaje | `src/data/site.json` |
| Textos de Personalizá | `src/data/pages/personalizado.json` |

Un producto con `"draft": true` todavía tiene datos para revisar (prenda y color).

## Páginas

- `/`: Shop, con filtros por prenda y un carrusel por edición.
- `/p/<id>`: la página de cada producto (es el link "Ver foto" del mensaje de WhatsApp).
- `/personalizado`: historia en pasos con el fondo de partículas, y el armador de diseños.
- `/nosotros` y `/preguntas-frecuentes`: en preparación.

## Comandos

| Comando | Qué hace |
| :-- | :-- |
| `npm.cmd run dev` | Prende el sitio en `localhost:4321` y se actualiza solo con cada cambio. |
| `npm.cmd run build` | Arma la versión final en `dist/`. |
| `npm.cmd run check` | Revisa que no haya errores en el código. |
| `npm.cmd test` | Pruebas rápidas (precios, carrito, mensaje). |
| `npm.cmd run test:e2e` | Pruebas en el navegador, en compu y celular (usan el puerto 4400). |
