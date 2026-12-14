# Fotos de las prendas del armador

Poné acá la foto de cada prenda, con fondo transparente (PNG), una por color y por lado:

    {prenda}-{color}-{frente|espalda}.png

Prendas: remera, chomba, musculosa, buzo, campera, short, pantalon, gorra.
Colores: negro, blanco (blanco solo remera, chomba y musculosa).

Ejemplos: `remera-negro-frente.png`, `remera-blanco-espalda.png`, `gorra-negro-frente.png`.

La foto tiene que ocupar el mismo cuadro que el dibujo de muestra (200 x 220, o el doble, 400 x 440, o más con la
misma forma). Las zonas de estampa se acomodan en `src/lib/armador/prendas.ts`. Si falta una foto, el armador usa el
dibujo de muestra.
