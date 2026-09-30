# UNICUM — Plan 2: Personalizá

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La página `/personalizado` con una historia de 3 pasos sobre video de fondo manejado por scroll y un armador (prenda, color, talle, zonas de estampa, notas) cuyo botón "Quiero mi diseño" abre WhatsApp con el pedido.

**Architecture:** Lógica pura en `src/lib/custom.ts` (qué prendas se personalizan, precio "desde", armado del `CustomOrder`), testeada con Vitest y enviada por el `orderChannel` existente. Una pieza reutilizable `ScrollStory.astro` (video sticky + capítulos) con GSAP/ScrollTrigger y Lenis, cargada solo en páginas que la usan (Nosotros la reutiliza en el plan 3). Isla React `CustomBuilder` con vista previa SVG `GarmentPreview`. El botón con brillo pasa a ser un estilo compartido.

**Tech Stack:** Astro 7, React 19, GSAP 3.15 (ScrollTrigger), Lenis 1.3, ffmpeg-static 5.3 (solo para preparar video), zod 4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-09-29-unicum-astro-design.md` (secciones 7 "Personalizá" y 8 "Animación y movimiento"). Decisiones posteriores del dueño, en el chat del 2026-09-30:
- Prendas que se personalizan: remera, buzo, musculosa, buzo bebé. Joggers y conjuntos quedan afuera.
- Zonas de estampa: frente, espalda, pecho chico (se quita manga).
- Se muestra "Desde $X", el precio base de la prenda.
- Sin subida de archivos.

## Global Constraints

- Solo localhost: nada de publicar ni hacer `git push`. Trabajo en la rama `feat/plan-2-personaliza`.
- Estética: paleta, fuentes y glass de `src/styles/tokens.css`. Textos en español rioplatense.
- `prefers-reduced-motion: reduce` → sin scrub, sin blur ni scroll suave. Los textos se ven fijos y el video queda como imagen (poster).
- GSAP y Lenis **no** pueden cargarse en el Shop (`/`).
- El código interno de producto nunca se muestra al cliente (regla del plan 1, sigue vigente).
- Mensaje personalizado, formato ya testeado en `buildMessage`: `Hola Unicum! Quiero mi diseño personalizado:\n<Prenda>, color <color>, talle <talle>, estampa: <zona> + <zona>.\n[Notas: …\n]Te paso mi diseño en PNG por acá.`
- Astro 7: todas las etiquetas cerradas. Espacios entre elementos en línea con `{' '}`.
- Commits con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- **Pedido sin ninguna zona de estampa** → el botón queda deshabilitado con un aviso. Nunca sale un mensaje sin estampa. Test: Task 1 (`buildCustomOrder` → `null`) y Task 5 (e2e).
- **Cambiar de prenda cuando el color o el talle elegido no existe en la nueva** (por ejemplo, buzo gris → musculosa) → se pasa al primer color o talle válido, sin mandar combinaciones imposibles. Test: Task 1 (combinación inválida → `null`) y Task 5 (e2e).
- **Notas con espacios, muy largas o con caracteres especiales** → se recortan (trim, máximo 300) y viajan intactas por WhatsApp. Test: Task 1.
- **"Reducir movimiento" activado** → capítulos visibles sin animación. Test: Task 4 (e2e).
- **El Shop no se vuelve más pesado** por GSAP y Lenis. Test: Task 4 (e2e revisa los JS que carga `/`).

---

### Task 1: Datos y lógica del armador

**Files:**
- Modify: `web/src/lib/schema.ts` (garments: `customizable`), `web/src/data/options.json`
- Create: `web/src/lib/custom.ts`
- Test: `web/tests/unit/custom.test.ts`

**Interfaces:**
- Consumes: `Options`, `Pricing`, `GarmentOption` (schema), `CustomOrder` (`src/lib/order/types.ts`).
- Produces: `type CustomSelection = { garment: string; color: string; size: string; zones: string[]; notes?: string }`, `MAX_NOTES = 300`, `customizableGarments(options): GarmentOption[]`, `startingPrice(pricing, garmentId): number`, `buildCustomOrder(sel, options, now?): CustomOrder | null`.

- [ ] **Step 1: Test (falla)**

`web/tests/unit/custom.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { buildCustomOrder, customizableGarments, startingPrice, MAX_NOTES } from '../../src/lib/custom';
import type { Options } from '../../src/lib/schema';

const options = {
  garments: [
    { id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro', 'blanco'], defaultSizes: ['S', 'M'], customizable: true },
    { id: 'pantalon', label: 'Jogger', plural: 'Joggers', defaultColors: ['negro'], defaultSizes: ['M'], customizable: false },
    { id: 'buzo', label: 'Buzo', plural: 'Buzos', defaultColors: ['negro', 'gris'], defaultSizes: ['L'], customizable: true },
  ],
  colors: [{ id: 'negro', label: 'Negro', hex: '#000000' }, { id: 'blanco', label: 'Blanco', hex: '#ffffff' }, { id: 'gris', label: 'Gris', hex: '#555555' }],
  printZones: [{ id: 'frente', label: 'Frente' }, { id: 'espalda', label: 'Espalda' }, { id: 'pecho', label: 'Pecho chico' }],
} as Options;
const now = new Date('2026-09-30T12:00:00Z');

describe('armador de diseño personalizado', () => {
  it('solo ofrece las prendas personalizables, en el orden de options.json', () => {
    expect(customizableGarments(options).map((g) => g.id)).toEqual(['remera', 'buzo']);
  });
  it('precio "desde" = precio base de la prenda (0 si no hay)', () => {
    expect(startingPrice({ buzo: { base: 45000 } }, 'buzo')).toBe(45000);
    expect(startingPrice({}, 'buzo')).toBe(0);
  });
  it('arma el pedido con etiquetas y las zonas en el orden de options.json', () => {
    expect(buildCustomOrder({ garment: 'buzo', color: 'negro', size: 'L', zones: ['espalda', 'frente'] }, options, now)).toEqual({
      kind: 'custom', createdAt: '2026-09-30T12:00:00.000Z', garment: 'Buzo', color: 'Negro', size: 'L', zones: ['Frente', 'Espalda'],
    });
  });
  it('sin zona de estampa no hay pedido', () => {
    expect(buildCustomOrder({ garment: 'buzo', color: 'negro', size: 'L', zones: [] }, options, now)).toBeNull();
  });
  it('combinaciones imposibles o prendas no personalizables no generan pedido', () => {
    expect(buildCustomOrder({ garment: 'remera', color: 'gris', size: 'S', zones: ['frente'] }, options, now)).toBeNull();
    expect(buildCustomOrder({ garment: 'remera', color: 'negro', size: 'XL', zones: ['frente'] }, options, now)).toBeNull();
    expect(buildCustomOrder({ garment: 'pantalon', color: 'negro', size: 'M', zones: ['frente'] }, options, now)).toBeNull();
    expect(buildCustomOrder({ garment: 'remera', color: 'negro', size: 'S', zones: ['manga'] }, options, now)).toBeNull();
  });
  it('las notas se recortan, se limitan y se omiten si quedan vacías', () => {
    const base = { garment: 'remera', color: 'negro', size: 'S', zones: ['pecho'] };
    expect(buildCustomOrder({ ...base, notes: '  Letras "doradas" & ñ ⭐  ' }, options, now)?.notes).toBe('Letras "doradas" & ñ ⭐');
    expect(buildCustomOrder({ ...base, notes: '   ' }, options, now)).not.toHaveProperty('notes');
    expect(buildCustomOrder({ ...base, notes: 'x'.repeat(500) }, options, now)?.notes).toHaveLength(MAX_NOTES);
  });
});
```

- [ ] **Step 2: Correr y ver que falla** — `npx vitest run tests/unit/custom.test.ts` → FAIL (no existe `custom`).

- [ ] **Step 3: Esquema y datos**

En `web/src/lib/schema.ts`, dentro del objeto de cada garment de `optionsSchema`, después de `defaultSizes`:
```ts
    // Se puede elegir en el armador de "Personalizá".
    customizable: z.boolean().default(false),
```
En `web/src/data/options.json`, agregar `"customizable": true` a `remera`, `buzo`, `musculosa` y `buzo-bebe`. Dejar `printZones` como:
```json
  "printZones": [
    { "id": "frente", "label": "Frente" },
    { "id": "espalda", "label": "Espalda" },
    { "id": "pecho", "label": "Pecho chico" }
  ]
```

- [ ] **Step 4: Implementar** `web/src/lib/custom.ts`:
```ts
import type { CustomOrder } from './order/types';
import type { GarmentOption, Options, Pricing } from './schema';

export type CustomSelection = { garment: string; color: string; size: string; zones: string[]; notes?: string };

export const MAX_NOTES = 300;

export function customizableGarments(options: Options): GarmentOption[] {
  return options.garments.filter((g) => g.customizable);
}

export function startingPrice(pricing: Pricing, garmentId: string): number {
  return pricing[garmentId]?.base ?? 0;
}

// Pedido con etiquetas legibles. null si falta algo o la combinación no existe.
export function buildCustomOrder(sel: CustomSelection, options: Options, now: Date = new Date()): CustomOrder | null {
  const garment = customizableGarments(options).find((g) => g.id === sel.garment);
  const color = options.colors.find((c) => c.id === sel.color);
  if (!garment || !color || !garment.defaultColors.includes(color.id) || !garment.defaultSizes.includes(sel.size)) return null;
  const zones = options.printZones.filter((z) => sel.zones.includes(z.id)).map((z) => z.label);
  if (!zones.length) return null;
  const notes = sel.notes?.trim().slice(0, MAX_NOTES);
  return {
    kind: 'custom',
    createdAt: now.toISOString(),
    garment: garment.label,
    color: color.label,
    size: sel.size,
    zones,
    ...(notes ? { notes } : {}),
  };
}
```

- [ ] **Step 5: Correr** — `npx vitest run` → PASS (todos).
- [ ] **Step 6: Commit** — `feat: lógica del armador de diseño personalizado`.

---

### Task 2: Botón con brillo como estilo compartido

**Files:**
- Create: `web/src/styles/glow-button.css`, `web/src/lib/ui/glow.ts`
- Modify: `web/src/components/shop/ProductCard.tsx`, `web/src/components/shop/ProductCard.css`
- Test: `web/tests/e2e/card.spec.ts` (ya existe; tiene que seguir pasando)

**Interfaces:**
- Produces: la clase `.glow-btn` (brillo que sigue al puntero y sube al hover) y `glowHandlers = { onPointerMove, onPointerLeave }` para `<button>` React.

- [ ] **Step 1:** Mover a `web/src/styles/glow-button.css`, con el selector `.glow-btn` en vez de `.pcard__add`, las reglas `@property --glow-x/--glow-y` y todo el bloque del botón (base, `::before`, `::after`, `span`, `:hover`, `:disabled`, `@media (hover: none)`). Dejar en `ProductCard.css` solo `.pcard__add { flex: 1; }`.
- [ ] **Step 2:** `web/src/lib/ui/glow.ts`:
```ts
import type { PointerEvent } from 'react';

// Brillo que sigue al puntero (estilo del botón "Ediciones limitadas" original).
// La suavidad la da la transición de CSS de --glow-x/--glow-y (ver glow-button.css).
function onPointerMove(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--glow-x', `${((e.clientX - r.left) / r.width) * 100}%`);
  el.style.setProperty('--glow-y', `${((e.clientY - r.top) / r.height) * 100}%`);
}

function onPointerLeave(e: PointerEvent<HTMLElement>) {
  e.currentTarget.style.setProperty('--glow-x', '50%');
  e.currentTarget.style.setProperty('--glow-y', '50%');
}

export const glowHandlers = { onPointerMove, onPointerLeave };
```
- [ ] **Step 3:** En `ProductCard.tsx`: borrar `followPointer`/`centerGlow`, importar `glowHandlers` y `'../../styles/glow-button.css'`, y dejar el botón como `<button type="button" className="pcard__add glow-btn" onClick={add} disabled={!canAdd} {...glowHandlers}>`.
- [ ] **Step 4:** `npx playwright test tests/e2e/card.spec.ts` → PASS (el brillo sigue al puntero).
- [ ] **Step 5: Commit** — `refactor: botón con brillo como estilo compartido`.

---

### Task 3: Preparar el video (ffmpeg sin instalar nada)

**Files:**
- Create: `web/scripts/encode-video.mjs`, `web/public/video/scaloneta-{desktop.mp4,mobile.mp4,poster.webp}`
- Modify: `web/package.json` (script `video`)

**Interfaces:**
- Produces: `npm run video -- <archivo> [nombre]` genera `public/video/<nombre>-desktop.mp4` (16:9, 1600×900), `-mobile.mp4` (9:16, 720×1280) y `-poster.webp`. Todos sin audio, con fotograma clave cada 8 cuadros, para que avanzar y retroceder con el scroll sea fluido.

- [ ] **Step 1:** `web/scripts/encode-video.mjs`:
```js
// Prepara un video para el fondo con scroll: sin audio, liviano y fácil de "rebobinar".
// Uso: npm run video -- ../img/SCALONETA.mp4 scaloneta
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { basename, extname } from 'node:path';
import ffmpeg from 'ffmpeg-static';

const [, , input, nameArg] = process.argv;
if (!input) {
  console.error('Uso: npm run video -- <archivo.mp4> [nombre]');
  process.exit(1);
}
const name = nameArg ?? basename(input, extname(input)).toLowerCase();
const out = 'public/video';
mkdirSync(out, { recursive: true });

const run = (args) => execFileSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', input, ...args], { stdio: 'inherit' });
// Fotograma clave cada 8 cuadros: permite avanzar y retroceder rápido sin trabar.
const h264 = ['-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-g', '8', '-keyint_min', '8', '-sc_threshold', '0', '-movflags', '+faststart'];
// Recorte al centro, sirva el original horizontal o vertical.
const landscape = "crop='min(iw,ih*16/9)':'min(ih,iw*9/16)',scale=1600:900";
const portrait = "crop='min(iw,ih*9/16)':'min(ih,iw*16/9)',scale=720:1280";

run([...h264, '-vf', `${landscape},fps=30`, '-crf', '28', `${out}/${name}-desktop.mp4`]);
run([...h264, '-vf', `${portrait},fps=30`, '-crf', '30', `${out}/${name}-mobile.mp4`]);
run(['-vf', landscape, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '70', `${out}/${name}-poster.webp`]);

for (const f of ['desktop.mp4', 'mobile.mp4', 'poster.webp']) {
  const size = statSync(`${out}/${name}-${f}`).size;
  console.log(`${name}-${f}: ${(size / 1024 / 1024).toFixed(2)} MB`);
}
```
- [ ] **Step 2:** En `package.json` → `"video": "node scripts/encode-video.mjs"`.
- [ ] **Step 3:** `npm run video -- ../img/SCALONETA.mp4 scaloneta` → Expected: los 3 archivos. Desktop ≤ ~4 MB y mobile ≤ ~3 MB (el original pesa 13,8 MB).
- [ ] **Step 4: Commit** — `feat: script para preparar videos de fondo y video provisorio`.

---

### Task 4: Historia con scroll (ScrollStory) y página Personalizá

**Files:**
- Create: `web/src/lib/motion/setup.ts`, `web/src/components/story/ScrollStory.astro`, `web/src/data/pages/personalizado.json`
- Modify: `web/src/pages/personalizado.astro`, `web/src/components/cart/CartDrawer.tsx` (`data-lenis-prevent`)
- Test: `web/tests/e2e/personaliza.spec.ts` (parte historia)

**Interfaces:**
- Produces: `initSmoothScroll(): Lenis | null`, `prefersReducedMotion(): boolean`. `<ScrollStory video={{ desktop, mobile, poster }} intro={{ kicker, title, text }} chapters={[{ kicker?, title, text }]} />`. El intro se renderiza con `h1` y los capítulos con `h2`. Todos llevan `[data-chapter]`.

- [ ] **Step 1: Tests (fallan)** `web/tests/e2e/personaliza.spec.ts`:
```ts
import { test, expect, type Page } from '@playwright/test';
import { prepare, waitHydrated } from './helpers';

test('la historia muestra el título y los 3 pasos', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado');
  await expect(page.locator('[data-chapter]')).toHaveCount(4);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Personalizá');
  for (const t of ['Traenos tu idea', 'Elegí tu prenda', 'Y listo']) {
    await expect(page.getByRole('heading', { name: t })).toBeAttached();
  }
});

test('con "reducir movimiento" los pasos se ven fijos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prepare(page);
  await page.goto('/personalizado');
  const step = page.getByRole('heading', { name: 'Traenos tu idea' });
  await step.scrollIntoViewIfNeeded();
  await expect(step).toBeVisible();
  await expect(step).toHaveCSS('opacity', '1');
});

async function scriptBodies(page: Page, path: string) {
  const bodies: string[] = [];
  page.on('response', async (r) => {
    if (r.request().resourceType() === 'script') bodies.push(await r.text().catch(() => ''));
  });
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  return bodies.join('\n');
}

test('el Shop no carga GSAP ni Lenis; Personalizá sí', async ({ page }) => {
  await prepare(page);
  expect(await scriptBodies(page, '/')).not.toMatch(/ScrollTrigger|lenis/i);
  expect(await scriptBodies(page, '/personalizado')).toMatch(/ScrollTrigger/);
});
```
Run: `npx playwright test tests/e2e/personaliza.spec.ts` → FAIL.

- [ ] **Step 2:** `web/src/lib/motion/setup.ts`:
```ts
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Scroll suave con inercia, sincronizado con ScrollTrigger. Una sola vez por página.
export function initSmoothScroll(): Lenis | null {
  if (lenis || prefersReducedMotion()) return lenis;
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export { gsap, ScrollTrigger };
```
- [ ] **Step 3:** `web/src/components/story/ScrollStory.astro`: el video queda sticky (`position: sticky; top: 0; height: 100vh`) con un velo en degradé, y los capítulos van encima (`margin-top: -100vh`, cada uno de `min-height: 100vh`, centrados). El video tiene `<source media="(max-width: 900px)">` para la versión de celular y `poster`. El script:
  - llama a `initSmoothScroll()`;
  - con reducir movimiento, agrega `.is-static` y termina;
  - si no, avanza el video según el progreso de la sección (`ScrollTrigger.create({ trigger, start: 'top top', end: 'bottom bottom', onUpdate })` → `video.currentTime = progress * (duration - 0.05)`), después de `loadedmetadata`;
  - arma un timeline con scrub por capítulo: los hijos entran (autoAlpha 0→1, y 60→0, blur 12→0) y salen (autoAlpha →0, y →-60, blur →12).
  
  CSS: `.js .story__chapter > * { opacity: 0 }` (GSAP lo anima) y `.story.is-static .story__chapter > * { opacity: 1 }`. Sin JS todo se ve.
- [ ] **Step 4:** `web/src/data/pages/personalizado.json`:
```json
{
  "video": "scaloneta",
  "intro": { "kicker": "Diseños personalizados", "title": "Personalizá", "text": "Traenos tu idea. Nosotros le ponemos la calidad para que tu remera sea tan Unicum como vos." },
  "chapters": [
    { "kicker": "Paso 1", "title": "Traenos tu idea", "text": "Mandanos tu diseño en PNG, en el tamaño real que quieras que tenga sobre la prenda." },
    { "kicker": "Paso 2", "title": "Elegí tu prenda", "text": "Remera, buzo, musculosa o buzo bebé. Color, talle y dónde va la estampa: más detallado el pedido, más fácil es." },
    { "kicker": "Paso 3", "title": "Y listo", "text": "Aboná con transferencia o tarjeta y en 7 días tenés tu prenda. Algodón premium 24.1: tu diseño, nivel Unicum." }
  ],
  "builder": { "title": "Armá tu diseño", "lead": "Elegí la prenda y dónde va la estampa. Al final te abrimos WhatsApp con todo listo." }
}
```
- [ ] **Step 5:** `web/src/pages/personalizado.astro`: `<main class="custom">` contiene `<ScrollStory …/>` y, debajo, `<section class="page custom__builder" id="armador">` con el título y el texto del builder (el armador entra en la Task 5).
- [ ] **Step 6:** En `CartDrawer.tsx`, agregar `data-lenis-prevent` al `<aside id="cart-drawer">`, para que Lenis no se coma el scroll interno del carrito.
- [ ] **Step 7:** `npx playwright test tests/e2e/personaliza.spec.ts` → PASS. Correr la suite completa → PASS.
- [ ] **Step 8: Commit** — `feat: historia con video y scroll (ScrollStory) en Personalizá`.

---

### Task 5: Armador (CustomBuilder + GarmentPreview)

**Files:**
- Create: `web/src/components/custom/CustomBuilder.tsx`, `web/src/components/custom/GarmentPreview.tsx`, `web/src/components/custom/CustomBuilder.css`
- Modify: `web/src/pages/personalizado.astro` (montar `<CustomBuilder client:visible options={catalog.options} pricing={catalog.pricing} />` dentro de `#armador`)
- Test: `web/tests/e2e/personaliza.spec.ts` (parte armador)

**Interfaces:**
- Consumes: `customizableGarments`, `startingPrice`, `buildCustomOrder`, `MAX_NOTES` (Task 1); `orderChannel` (plan 1); `formatPrice`; `glowHandlers` y `.glow-btn` (Task 2).
- Produces: `[data-builder]` en el DOM. Radios accesibles por nombre de prenda, color (etiqueta) y talle; checkboxes por zona; textarea con etiqueta "Contanos tu idea (opcional)"; botón "Quiero mi diseño".

- [ ] **Step 1: Tests (fallan)**, agregados a `personaliza.spec.ts`:
```ts
async function openBuilder(page: Page) {
  await prepare(page);
  await page.goto('/personalizado#armador');
  const b = page.locator('[data-builder]');
  await b.scrollIntoViewIfNeeded();
  await waitHydrated(b);
  return b;
}

test('"Quiero mi diseño" arma el mensaje con todo lo elegido', async ({ page }) => {
  const b = await openBuilder(page);
  await b.locator('label', { hasText: /^Buzo$/ }).click();
  await b.locator('label', { hasText: /^L$/ }).click();
  await b.locator('label', { hasText: 'Espalda' }).click(); // "Frente" viene marcado
  await b.getByLabel(/Contanos tu idea/).fill('Letras doradas');
  await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened).toHaveLength(1);
  expect(decodeURIComponent(opened[0].split('?text=')[1])).toBe(
    'Hola Unicum! Quiero mi diseño personalizado:\nBuzo, color negro, talle L, estampa: frente + espalda.\nNotas: Letras doradas\nTe paso mi diseño en PNG por acá.',
  );
});

test('sin zona de estampa no se puede pedir', async ({ page }) => {
  const b = await openBuilder(page);
  await b.locator('label', { hasText: 'Frente' }).click(); // desmarca la única zona
  await expect(b.getByRole('button', { name: 'Quiero mi diseño' })).toBeDisabled();
  await expect(b.getByText('Elegí al menos una zona de estampa.')).toBeVisible();
});

test('al cambiar de prenda, color y talle pasan a uno válido', async ({ page }) => {
  const b = await openBuilder(page);
  await b.locator('label', { hasText: /^Buzo$/ }).click();
  await b.locator('label', { hasText: 'Gris' }).click();
  await b.locator('label', { hasText: /^Buzo bebé$/ }).click(); // no tiene gris ni talles de adulto
  await expect(b.getByRole('radio', { name: 'Negro' })).toBeChecked();
  await expect(b.getByRole('button', { name: 'Quiero mi diseño' })).toBeEnabled();
});
```
Run → FAIL (`[data-builder]` no existe).

- [ ] **Step 2:** `GarmentPreview.tsx`: un SVG `viewBox="0 0 200 220"` con la silueta según la prenda (remera, musculosa, buzo con capucha y bolsillo adelante, buzo bebé más chico). Relleno = hex del color, borde que contraste (claro u oscuro según la luminancia) y un degradé suave para dar volumen. Muestra las zonas elegidas de la vista actual: frente (rectángulo grande en el pecho) y pecho chico (a la izquierda del que la usa, o sea a la derecha en pantalla) en la vista frente; espalda en la vista espalda. Las zonas van con borde punteado y etiqueta. `role="img"` con `aria-label` descriptivo.
- [ ] **Step 3:** `CustomBuilder.tsx`: los estados son prenda (la primera personalizable), color, talle (el primero, o "M" si existe), zonas (`['frente']`), notas y vista (`'front'`).
  - Al elegir prenda: si el color o el talle no existe en la nueva prenda, pasa al primero válido.
  - Al marcar espalda, la vista pasa a espalda. Al marcar frente o pecho, a frente.
  - `order = buildCustomOrder(...)`. El botón `glow-btn` "Quiero mi diseño" queda deshabilitado si `order` es `null`. Al enviar, `orderChannel.send(order)`.
  - Precio: `startingPrice > 0` → `Desde $X`; si no, `Precio a consultar`.
  - Aviso "Elegí al menos una zona de estampa." cuando no hay zonas.
  - Nota: "Después de abrir WhatsApp, mandanos tu diseño en PNG."
  - Layout: vista previa sticky a la izquierda y formulario a la derecha; en celular, uno arriba del otro. Opciones con el mismo estilo de chips y swatches de la card.
- [ ] **Step 4:** Montar en la página. `npx playwright test tests/e2e/personaliza.spec.ts` → PASS. Suite completa → PASS.
- [ ] **Step 5: Commit** — `feat: armador de diseño personalizado con vista previa`.

---

### Task 6: Verificación

- [ ] **Step 1:** `npx astro check` → 0 errores. `npx vitest run` y `npx playwright test` → todo PASS.
- [ ] **Step 2:** Lighthouse en celular sobre `/personalizado` y `/`: el Shop tiene que seguir en ≥ 90. Anotar el número de Personalizá (el video pesa; objetivo ≥ 85, y si queda por debajo, anotar por qué).
- [ ] **Step 3:** Capturas (Playwright) de Personalizá en 1440×900 y en Pixel 7: un capítulo a mitad de animación y el armador con buzo + espalda. Revisar contra la estética.
- [ ] **Step 4: Commit** de los ajustes que surjan.
