# UNICUM — Plan 1: Base + Shop + Carrito

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tener corriendo en localhost un sitio Astro con el layout de UNICUM (nav, fondo, preloader, WhatsApp) y un Shop como inicio (filtros por prenda, un carrusel por edición, card con hover), con un carrito que persiste entre páginas y termina en un mensaje de WhatsApp.

**Architecture:** Astro genera HTML estático. React se usa solo en islas: `ProductCard` (una por producto, `client:visible`) y `Cart` (botón + aviso + panel, `client:only`). La lógica (esquemas, precio, stock, carrito, pedido, mensaje) es TypeScript puro en `src/lib/`, testeada con Vitest y reutilizable por el panel futuro. Los datos son JSON en `src/content/` y `src/data/`, validados con zod al construir.

**Tech Stack:** Astro 7, @astrojs/react 7, React 19, nanostores 1 + @nanostores/persistent + @nanostores/react, zod 4, Vitest 5, Playwright 1.63, Node 24.

**Spec:** `docs/superpowers/specs/2026-09-29-unicum-astro-design.md`

Este es el plan 1 de 4. Siguientes: 2) Personalizá, 3) Nosotros + Preguntas frecuentes (video con scroll, GSAP, Lenis), 4) Pulido (accesibilidad, Lighthouse final, capturas).

### Ajustes respecto del spec (decididos al planificar)

- **Validación:** JSON + esquemas zod en `src/lib/schema.ts`, validados por `getCatalog()`, en vez de content collections de Astro. El objetivo del spec se mantiene (un dato mal cargado frena el build con un mensaje claro), y además esos mismos esquemas los puede usar el panel futuro sin depender de Astro.
- **Filtros:** script de Astro sin React (es solo mostrar/ocultar; así pesa 0 KB de React).
- **Imágenes:** solo WebP (AVIF tarda mucho en generarse para 62 fotos × 4 tamaños y el ahorro extra es chico).
- **Mensaje:** cada línea muestra el subtotal (precio × cantidad) con este formato: `• Dibu Dibu (Edición Scaloneta), remera, color negro, talle M ×2, $60.000`.
- **Carpeta de la edición Bohemia:** las fotos de `Gallery/img/atlanta` pasan a `web/src/assets/products/bohemia`.

## Global Constraints

- Todo en `web/`. **No se modifica nada fuera de `web/` y `docs/`.** El sitio viejo queda intacto.
- **Solo localhost.** Prohibido publicar, conectar Netlify/Vercel o hacer `git push`. Los commits locales sí.
- Número de WhatsApp: `5491131514981`, solo en `web/src/data/site.json`.
- Paleta: violeta `#3d0066`, azul `#0022ff`, magenta `#ff0066`. Degradé del preloader: `#973BED, #007CFF, #FFC800, #ff00ff, #00E0ED, #00DA72, #973BED`. Fondo `#050505`.
- Fuentes: Bebas Neue (títulos), Artifika (subtítulos), Roboto (texto), Cinzel 500 (logo del nav).
- En celular (`hover: none`) la card de producto va **siempre abierta**. En escritorio se abre con hover o con foco de teclado.
- Precios por tipo de prenda (`pricing.json`), con precio especial por talle. `priceOverride` es opcional por producto.
- Un producto sin `variants` está disponible en todos sus colores y talles.
- Los precios en 0 se muestran como `$ —`, y el mensaje de WhatsApp omite montos y total si algún ítem tiene precio 0.
- Aviso de datos provisorios **solo en dev** (`import.meta.env.DEV`).
- `prefers-reduced-motion: reduce`: sin animaciones de movimiento ni blur.
- Astro 7: todo elemento no-void necesita su etiqueta de cierre. Los espacios entre etiquetas siguen reglas JSX (usar `{' '}` si hace falta un espacio entre elementos en línea).
- Textos visibles en español rioplatense. Comentarios del código en español, cortos.
- Todos los commits terminan con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- **Carrito guardado dañado o de otra versión** (JSON roto, otra forma, cantidades inválidas) → el carrito arranca vacío o se limpia sin romper la página. Tests: Task 4 (`decodeCart`) y Task 9 (e2e con `localStorage` roto).
- **Producto que quedó en el carrito de alguien pero ya no existe o está oculto** → se descarta en silencio al abrir el sitio y no llega al mensaje. Tests: Task 5 (`resolveLine` → `null`) y Task 9 (e2e con id inexistente).
- **Filtro inválido en la URL** (`?prenda=xyz`) → se muestra "Todo" con todas las ediciones. Test: Task 8 (e2e).
- **Caracteres especiales en nombres** (tildes, ñ, comillas, `&`, `#`, emojis) → el mensaje llega igual a WhatsApp. Test: Task 5 (`whatsappUrl`).
- **Producto sin stock en ninguna variante, o color sin ningún talle disponible** → la card dice "Sin stock", el botón queda deshabilitado y no se puede elegir una combinación inválida. Tests: Task 3 (`firstAvailable`, `isColorAvailable`).

---

### Task 1: Proyecto Astro + React + herramientas de test

**Files:**
- Create: `web/` (plantilla minimal de Astro), `web/vitest.config.ts`, `web/playwright.config.ts`
- Modify: `web/package.json` (scripts), `web/astro.config.mjs`
- Delete: `web/public/favicon.svg`, `web/public/favicon.ico` (si existen)

**Interfaces:**
- Produces: `npm run dev` (http://localhost:4321), `npm run build`, `npm run preview`, `npm test` (Vitest), `npm run test:e2e` (Playwright).

- [ ] **Step 1: Crear el proyecto**

Desde la raíz `UNICUM PAG`:
```bash
npm create astro@latest web -- --template minimal --install --no-git --skip-houston --yes
cd web
npx astro add react --yes
npm i nanostores @nanostores/react @nanostores/persistent zod
npm i -D vitest @playwright/test
npx playwright install chromium
```
Si algún paquete no resuelve su versión mayor esperada (Astro 7, zod 4), anotarlo y seguir con la que instale npm. Solo cambia algo si la API difiere.

- [ ] **Step 2: Configurar Astro**

`web/astro.config.mjs`:
```js
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
  server: { port: 4321 },
});
```

- [ ] **Step 3: Configurar Vitest y Playwright**

`web/vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
```

`web/playwright.config.ts`:
```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4321' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4321',
    url: 'http://localhost:4321',
    reuseExistingServer: true,
    timeout: 300_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
```

En `web/package.json`, dentro de `"scripts"`, agregar:
```json
"test": "vitest run",
"test:e2e": "playwright test"
```

- [ ] **Step 4: Verificar**

```bash
npm run build
npx vitest run --passWithNoTests
```
Expected: build OK (1 página) y Vitest sin errores.

- [ ] **Step 5: Commit**

```bash
git add -A .
git commit -m "chore: proyecto Astro con React, Vitest y Playwright

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Esquemas de datos + precio + stock

**Files:**
- Create: `web/src/lib/schema.ts`, `web/src/lib/pricing.ts`, `web/src/lib/stock.ts`
- Test: `web/tests/unit/pricing.test.ts`, `web/tests/unit/stock.test.ts`

**Interfaces:**
- Produces:
  - `schema.ts`: `editionSchema`, `variantSchema`, `productSchema`, `priceEntrySchema`, `pricingSchema`, `optionsSchema`, `siteSchema` y los tipos `Edition`, `Variant`, `Product`, `PriceEntry`, `Pricing`, `Options`, `ColorOption`, `GarmentOption`, `Site`, `Catalog`.
  - `pricing.ts`: `unitPrice(entry: PriceEntry | undefined, size: string, override?: number): number` y `formatPrice(amount: number): string`.
  - `stock.ts`: `resolveOptions(product, options): { colors: string[]; sizes: string[] }`, `isAvailable(product, color, size): boolean`, `isColorAvailable(product, color, sizes): boolean`, `firstAvailable(product, colors, sizes): { color: string; size: string } | null`.

- [ ] **Step 1: Escribir los esquemas**

`web/src/lib/schema.ts`:
```ts
import { z } from 'zod';

// Misma forma que va a usar la base de datos del panel.
const slug = z.string().regex(/^[a-z0-9-]+$/, 'solo minúsculas, números y guiones');

export const editionSchema = z.object({
  slug,
  name: z.string().min(1),
  tagline: z.string(),
  description: z.string(),
  order: z.number().int(),
  visible: z.boolean().default(true),
});

export const variantSchema = z.object({
  color: z.string(),
  size: z.string(),
  stock: z.number().int().min(0),
});

export const productSchema = z.object({
  id: slug,
  edition: slug,
  name: z.string().min(1),
  garment: slug,
  images: z.array(z.string()).min(1),
  colors: z.array(z.string()).min(1).optional(),
  sizes: z.array(z.string()).min(1).optional(),
  variants: z.array(variantSchema).optional(),
  priceOverride: z.number().int().positive().optional(),
  badges: z.array(z.string()).optional(),
  draft: z.boolean().default(false),
  visible: z.boolean().default(true),
});

export const priceEntrySchema = z.object({
  base: z.number().int().min(0),
  special: z.record(z.string(), z.number().int().min(0)).optional(),
});

export const pricingSchema = z.record(z.string(), priceEntrySchema);

export const optionsSchema = z.object({
  garments: z.array(z.object({
    id: slug,
    label: z.string(),
    plural: z.string(),
    defaultColors: z.array(z.string()).min(1),
    defaultSizes: z.array(z.string()).min(1),
  })).min(1),
  colors: z.array(z.object({
    id: slug,
    label: z.string(),
    hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  })).min(1),
  printZones: z.array(z.object({ id: slug, label: z.string() })).min(1),
});

export const siteSchema = z.object({
  brand: z.string(),
  whatsapp: z.string().regex(/^\d{8,15}$/, 'solo números, con código de país'),
  whatsappGreeting: z.string(),
});

export type Edition = z.output<typeof editionSchema>;
export type Variant = z.output<typeof variantSchema>;
export type Product = z.output<typeof productSchema>;
export type PriceEntry = z.output<typeof priceEntrySchema>;
export type Pricing = z.output<typeof pricingSchema>;
export type Options = z.output<typeof optionsSchema>;
export type ColorOption = Options['colors'][number];
export type GarmentOption = Options['garments'][number];
export type Site = z.output<typeof siteSchema>;

export type Catalog = {
  editions: Edition[];
  products: Product[];
  pricing: Pricing;
  options: Options;
  site: Site;
};
```

- [ ] **Step 2: Escribir los tests de precio y stock (fallan)**

`web/tests/unit/pricing.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { unitPrice, formatPrice } from '../../src/lib/pricing';

const remera = { base: 30000, special: { XXL: 34000 } };

describe('unitPrice', () => {
  it('usa el precio base de la prenda', () => {
    expect(unitPrice(remera, 'M')).toBe(30000);
  });
  it('usa el precio especial del talle', () => {
    expect(unitPrice(remera, 'XXL')).toBe(34000);
  });
  it('el precio propio del producto gana', () => {
    expect(unitPrice(remera, 'XXL', 50000)).toBe(50000);
  });
  it('sin lista de precios devuelve 0', () => {
    expect(unitPrice(undefined, 'M')).toBe(0);
  });
});

describe('formatPrice', () => {
  it('formatea con punto de miles', () => {
    expect(formatPrice(30000)).toBe('$30.000');
    expect(formatPrice(1234567)).toBe('$1.234.567');
    expect(formatPrice(900)).toBe('$900');
  });
  it('0 o menos es precio provisorio', () => {
    expect(formatPrice(0)).toBe('$ —');
  });
});
```

`web/tests/unit/stock.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { resolveOptions, isAvailable, isColorAvailable, firstAvailable } from '../../src/lib/stock';
import type { Options } from '../../src/lib/schema';

const options = {
  garments: [{ id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro', 'blanco'], defaultSizes: ['S', 'M', 'L'] }],
  colors: [],
  printZones: [],
} as unknown as Options;

describe('resolveOptions', () => {
  it('usa los valores por defecto de la prenda', () => {
    expect(resolveOptions({ garment: 'remera' }, options)).toEqual({ colors: ['negro', 'blanco'], sizes: ['S', 'M', 'L'] });
  });
  it('los del producto ganan', () => {
    expect(resolveOptions({ garment: 'remera', colors: ['negro'], sizes: ['XL'] }, options)).toEqual({ colors: ['negro'], sizes: ['XL'] });
  });
  it('prenda desconocida devuelve listas vacías', () => {
    expect(resolveOptions({ garment: 'otra' }, options)).toEqual({ colors: [], sizes: [] });
  });
});

describe('stock', () => {
  const sinVariantes = {};
  const conVariantes = {
    variants: [
      { color: 'negro', size: 'M', stock: 3 },
      { color: 'negro', size: 'L', stock: 0 },
      { color: 'blanco', size: 'S', stock: 0 },
    ],
  };

  it('sin variantes todo está disponible', () => {
    expect(isAvailable(sinVariantes, 'negro', 'XL')).toBe(true);
  });
  it('con variantes solo lo que tiene stock', () => {
    expect(isAvailable(conVariantes, 'negro', 'M')).toBe(true);
    expect(isAvailable(conVariantes, 'negro', 'L')).toBe(false);
    expect(isAvailable(conVariantes, 'negro', 'S')).toBe(false); // no figura
  });
  it('un color sin talles disponibles no está disponible', () => {
    expect(isColorAvailable(conVariantes, 'blanco', ['S', 'M', 'L'])).toBe(false);
    expect(isColorAvailable(conVariantes, 'negro', ['S', 'M', 'L'])).toBe(true);
  });
  it('firstAvailable elige la primera combinación con stock', () => {
    expect(firstAvailable(conVariantes, ['blanco', 'negro'], ['S', 'M', 'L'])).toEqual({ color: 'negro', size: 'M' });
  });
  it('firstAvailable devuelve null si no hay stock en nada', () => {
    const agotado = { variants: [{ color: 'negro', size: 'M', stock: 0 }] };
    expect(firstAvailable(agotado, ['negro'], ['M'])).toBeNull();
  });
});
```

- [ ] **Step 3: Correr los tests y ver que fallan**

Run: `npx vitest run tests/unit/pricing.test.ts tests/unit/stock.test.ts`
Expected: FAIL (no se encuentran `pricing` ni `stock`).

- [ ] **Step 4: Implementar**

`web/src/lib/pricing.ts`:
```ts
import type { PriceEntry } from './schema';

// Precio de una unidad: propio del producto → especial del talle → base de la prenda.
export function unitPrice(entry: PriceEntry | undefined, size: string, override?: number): number {
  if (override !== undefined) return override;
  if (!entry) return 0;
  return entry.special?.[size] ?? entry.base;
}

// "$30.000". Un precio en 0 es provisorio y se muestra como "$ —".
export function formatPrice(amount: number): string {
  if (amount <= 0) return '$ —';
  return '$' + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
```

`web/src/lib/stock.ts`:
```ts
import type { Options, Product } from './schema';

type StockInfo = Pick<Product, 'variants'>;

export function resolveOptions(
  product: Pick<Product, 'garment'> & Partial<Pick<Product, 'colors' | 'sizes'>>,
  options: Options,
): { colors: string[]; sizes: string[] } {
  const garment = options.garments.find((g) => g.id === product.garment);
  return {
    colors: product.colors ?? garment?.defaultColors ?? [],
    sizes: product.sizes ?? garment?.defaultSizes ?? [],
  };
}

// Sin variantes cargadas = todo disponible.
export function isAvailable(product: StockInfo, color: string, size: string): boolean {
  if (!product.variants) return true;
  const variant = product.variants.find((v) => v.color === color && v.size === size);
  return !!variant && variant.stock > 0;
}

export function isColorAvailable(product: StockInfo, color: string, sizes: string[]): boolean {
  return sizes.some((size) => isAvailable(product, color, size));
}

export function firstAvailable(
  product: StockInfo,
  colors: string[],
  sizes: string[],
): { color: string; size: string } | null {
  for (const color of colors) {
    for (const size of sizes) {
      if (isAvailable(product, color, size)) return { color, size };
    }
  }
  return null;
}
```

- [ ] **Step 5: Correr los tests y ver que pasan**

Run: `npx vitest run tests/unit/pricing.test.ts tests/unit/stock.test.ts`
Expected: PASS (todos).

- [ ] **Step 6: Commit**

```bash
git add -A .
git commit -m "feat: esquemas de datos, precio y stock

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Validación del catálogo

**Files:**
- Create: `web/src/lib/validate.ts`
- Test: `web/tests/unit/validate.test.ts`

**Interfaces:**
- Consumes: esquemas y tipos de `schema.ts`, `resolveOptions` de `stock.ts`.
- Produces: `validateCatalog(raw: RawCatalog, imageExists?: (path: string) => boolean): Catalog`. Tira `Error` con el mensaje `"Datos del catálogo con errores:\n- ..."` listando **todos** los problemas. `RawCatalog = { editions: unknown[]; products: unknown[]; pricing: unknown; options: unknown; site: unknown }`.

- [ ] **Step 1: Escribir el test (falla)**

`web/tests/unit/validate.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { validateCatalog, type RawCatalog } from '../../src/lib/validate';

function base(): RawCatalog {
  return {
    editions: [{ slug: 'scaloneta', name: 'Edición Scaloneta', tagline: 't', description: 'd', order: 1 }],
    products: [{ id: 'scaloneta-05', edition: 'scaloneta', name: 'Dibu', garment: 'remera', images: ['scaloneta/5.png'] }],
    pricing: { remera: { base: 30000 } },
    options: {
      garments: [{ id: 'remera', label: 'Remera', plural: 'Remeras', defaultColors: ['negro'], defaultSizes: ['M'] }],
      colors: [{ id: 'negro', label: 'Negro', hex: '#0b0b0b' }],
      printZones: [{ id: 'frente', label: 'Frente' }],
    },
    site: { brand: 'UNICUM', whatsapp: '5491131514981', whatsappGreeting: 'Hola Unicum!' },
  };
}

describe('validateCatalog', () => {
  it('acepta datos correctos y aplica valores por defecto', () => {
    const c = validateCatalog(base());
    expect(c.products[0].visible).toBe(true);
    expect(c.products[0].draft).toBe(false);
    expect(c.editions[0].visible).toBe(true);
  });

  it('junta todos los errores en un solo mensaje', () => {
    const raw = base();
    raw.products = [
      { id: 'a', edition: 'no-existe', name: 'A', garment: 'remera', images: ['x.png'] },
      { id: 'a', edition: 'scaloneta', name: 'B', garment: 'buzo', images: ['y.png'] },
      { id: 'c', edition: 'scaloneta', name: '', garment: 'remera', images: ['z.png'] },
    ];
    let message = '';
    try { validateCatalog(raw); } catch (e) { message = (e as Error).message; }
    expect(message).toContain('Datos del catálogo con errores');
    expect(message).toContain('edición "no-existe"');
    expect(message).toContain('id repetido "a"');
    expect(message).toContain('prenda "buzo"');
    expect(message).toContain('producto #2');
  });

  it('detecta colores, talles de variantes e imágenes que no existen', () => {
    const raw = base();
    raw.products = [{
      id: 'scaloneta-05', edition: 'scaloneta', name: 'Dibu', garment: 'remera', images: ['falta.png'],
      colors: ['fucsia'], variants: [{ color: 'negro', size: 'XXL', stock: 1 }],
    }];
    let message = '';
    try { validateCatalog(raw, (p) => p !== 'falta.png'); } catch (e) { message = (e as Error).message; }
    expect(message).toContain('imagen "falta.png"');
    expect(message).toContain('color "fucsia"');
    expect(message).toContain('talle "XXL"');
  });

  it('exige precio para cada prenda usada', () => {
    const raw = base();
    raw.pricing = {};
    expect(() => validateCatalog(raw)).toThrow(/sin precio en pricing.json/);
  });
});
```

- [ ] **Step 2: Correr y ver que falla**

Run: `npx vitest run tests/unit/validate.test.ts`
Expected: FAIL (no existe `validate`).

- [ ] **Step 3: Implementar**

`web/src/lib/validate.ts`:
```ts
import type { z } from 'zod';
import {
  editionSchema, optionsSchema, pricingSchema, productSchema, siteSchema,
  type Catalog, type Edition, type Product,
} from './schema';
import { resolveOptions } from './stock';

export type RawCatalog = {
  editions: unknown[];
  products: unknown[];
  pricing: unknown;
  options: unknown;
  site: unknown;
};

export function validateCatalog(raw: RawCatalog, imageExists: (path: string) => boolean = () => true): Catalog {
  const issues: string[] = [];

  function parse<S extends z.ZodType>(schema: S, value: unknown, label: string): z.output<S> | undefined {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    const detail = result.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`).join('; ');
    issues.push(`${label}: ${detail}`);
    return undefined;
  }

  const idOf = (value: unknown) =>
    value && typeof value === 'object' && 'id' in value ? ` (${String((value as { id: unknown }).id)})` : '';

  const options = parse(optionsSchema, raw.options, 'options.json');
  const pricing = parse(pricingSchema, raw.pricing, 'pricing.json');
  const site = parse(siteSchema, raw.site, 'site.json');
  const editions = raw.editions
    .map((e, i) => parse(editionSchema, e, `edición #${i}`))
    .filter((e): e is Edition => !!e);
  const products = raw.products
    .map((p, i) => parse(productSchema, p, `producto #${i}${idOf(p)}`))
    .filter((p): p is Product => !!p);

  const seenEditions = new Set<string>();
  for (const e of editions) {
    if (seenEditions.has(e.slug)) issues.push(`edición: slug repetido "${e.slug}"`);
    seenEditions.add(e.slug);
  }

  const seenProducts = new Set<string>();
  for (const p of products) {
    const where = `producto "${p.id}"`;
    if (seenProducts.has(p.id)) issues.push(`${where}: id repetido "${p.id}"`);
    seenProducts.add(p.id);
    if (!seenEditions.has(p.edition)) issues.push(`${where}: la edición "${p.edition}" no existe`);
    for (const img of p.images) {
      if (!imageExists(img)) issues.push(`${where}: la imagen "${img}" no está en src/assets/products`);
    }
    if (!options) continue;
    if (!options.garments.some((g) => g.id === p.garment)) {
      issues.push(`${where}: la prenda "${p.garment}" no está en options.json`);
      continue;
    }
    if (pricing && !pricing[p.garment]) issues.push(`${where}: la prenda "${p.garment}" está sin precio en pricing.json`);
    const { colors, sizes } = resolveOptions(p, options);
    for (const c of colors) {
      if (!options.colors.some((x) => x.id === c)) issues.push(`${where}: el color "${c}" no está en options.json`);
    }
    for (const v of p.variants ?? []) {
      if (!colors.includes(v.color)) issues.push(`${where}: variante con color "${v.color}" que el producto no ofrece`);
      if (!sizes.includes(v.size)) issues.push(`${where}: variante con talle "${v.size}" que el producto no ofrece`);
    }
  }

  if (issues.length || !options || !pricing || !site) {
    throw new Error('Datos del catálogo con errores:\n- ' + issues.join('\n- '));
  }

  return {
    editions: [...editions].sort((a, b) => a.order - b.order),
    products,
    pricing,
    options,
    site,
  };
}
```

- [ ] **Step 4: Correr y ver que pasa**

Run: `npx vitest run tests/unit/validate.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A .
git commit -m "feat: validación del catálogo con errores claros

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Carrito (lógica + estado persistente)

**Files:**
- Create: `web/src/lib/cart/cart.ts`, `web/src/lib/cart/store.ts`
- Test: `web/tests/unit/cart.test.ts`

**Interfaces:**
- Produces:
  - `cart.ts`: `type CartLine = { productId: string; color: string; size: string; qty: number }`, `MAX_QTY = 99`, `lineKey(line): string` (`"id|color|size"`), `addLine(lines, line): CartLine[]`, `setQty(lines, key, qty): CartLine[]` (qty ≤ 0 lo quita), `removeLine(lines, key): CartLine[]`, `pruneLines(lines, validIds: Set<string>): CartLine[]`, `countItems(lines): number`, `decodeCart(raw: string | undefined): CartLine[]`.
  - `store.ts`: `$cart` (persistentAtom en la clave `unicum:cart`), `$cartOpen: atom<boolean>`, `$lastAdded: atom<{ name: string; at: number } | null>`, `addToCart(line: CartLine, name: string): void`, `updateQty(key: string, qty: number): void`, `removeFromCart(key: string): void`, `clearCart(): void`, `pruneCart(validIds: Set<string>): void`.

- [ ] **Step 1: Escribir el test (falla)**

`web/tests/unit/cart.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { addLine, setQty, removeLine, pruneLines, countItems, decodeCart, lineKey, MAX_QTY, type CartLine } from '../../src/lib/cart/cart';

const dibuM: CartLine = { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 };

describe('carrito', () => {
  it('agregar el mismo ítem suma cantidad', () => {
    const lines = addLine(addLine([], dibuM), { ...dibuM, qty: 2 });
    expect(lines).toEqual([{ ...dibuM, qty: 3 }]);
  });
  it('mismo producto con otro talle es otra línea', () => {
    expect(addLine([dibuM], { ...dibuM, size: 'L' })).toHaveLength(2);
  });
  it('la cantidad no pasa del máximo', () => {
    expect(addLine([{ ...dibuM, qty: 98 }], { ...dibuM, qty: 5 })[0].qty).toBe(MAX_QTY);
    expect(setQty([dibuM], lineKey(dibuM), 500)[0].qty).toBe(MAX_QTY);
  });
  it('cantidad 0 quita la línea', () => {
    expect(setQty([dibuM], lineKey(dibuM), 0)).toEqual([]);
  });
  it('quitar y contar', () => {
    const lines = [dibuM, { ...dibuM, size: 'L', qty: 2 }];
    expect(countItems(lines)).toBe(3);
    expect(removeLine(lines, lineKey(dibuM))).toHaveLength(1);
  });
  it('descarta productos que ya no existen', () => {
    expect(pruneLines([dibuM, { ...dibuM, productId: 'borrado' }], new Set(['scaloneta-05']))).toEqual([dibuM]);
  });
  it('no modifica el array original', () => {
    const lines = [dibuM];
    addLine(lines, dibuM);
    expect(lines).toEqual([dibuM]);
  });
});

describe('decodeCart', () => {
  it('lee un carrito válido', () => {
    expect(decodeCart(JSON.stringify([dibuM]))).toEqual([dibuM]);
  });
  it('JSON roto, vacío u otra forma → carrito vacío', () => {
    expect(decodeCart('{roto')).toEqual([]);
    expect(decodeCart(undefined)).toEqual([]);
    expect(decodeCart('{"items":[]}')).toEqual([]);
  });
  it('descarta líneas inválidas y conserva las buenas', () => {
    const raw = JSON.stringify([dibuM, { productId: 1 }, { ...dibuM, size: 'L', qty: 0 }, { ...dibuM, size: 'S', qty: 2.5 }]);
    expect(decodeCart(raw)).toEqual([dibuM]);
  });
});
```

- [ ] **Step 2: Correr y ver que falla**

Run: `npx vitest run tests/unit/cart.test.ts`
Expected: FAIL (no existe `cart`).

- [ ] **Step 3: Implementar la lógica**

`web/src/lib/cart/cart.ts`:
```ts
export type CartLine = { productId: string; color: string; size: string; qty: number };

export const MAX_QTY = 99;

const clampQty = (qty: number) => Math.min(MAX_QTY, qty);

export const lineKey = (line: Pick<CartLine, 'productId' | 'color' | 'size'>) =>
  `${line.productId}|${line.color}|${line.size}`;

export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  const key = lineKey(line);
  if (!lines.some((l) => lineKey(l) === key)) return [...lines, { ...line, qty: clampQty(line.qty) }];
  return lines.map((l) => (lineKey(l) === key ? { ...l, qty: clampQty(l.qty + line.qty) } : l));
}

export function setQty(lines: CartLine[], key: string, qty: number): CartLine[] {
  if (qty <= 0) return removeLine(lines, key);
  return lines.map((l) => (lineKey(l) === key ? { ...l, qty: clampQty(qty) } : l));
}

export function removeLine(lines: CartLine[], key: string): CartLine[] {
  return lines.filter((l) => lineKey(l) !== key);
}

export function pruneLines(lines: CartLine[], validIds: Set<string>): CartLine[] {
  return lines.filter((l) => validIds.has(l.productId));
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0);
}

const isLine = (v: unknown): v is CartLine => {
  if (!v || typeof v !== 'object') return false;
  const l = v as Record<string, unknown>;
  return typeof l.productId === 'string' && typeof l.color === 'string' && typeof l.size === 'string'
    && Number.isInteger(l.qty) && (l.qty as number) >= 1 && (l.qty as number) <= MAX_QTY;
};

// Lo guardado en el navegador puede estar roto o ser de otra versión del sitio.
export function decodeCart(raw: string | undefined): CartLine[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isLine) : [];
  } catch {
    return [];
  }
}
```

- [ ] **Step 4: Implementar el estado compartido**

`web/src/lib/cart/store.ts`:
```ts
import { atom } from 'nanostores';
import { persistentAtom } from '@nanostores/persistent';
import { addLine, decodeCart, pruneLines, removeLine, setQty, type CartLine } from './cart';

// Se guarda en localStorage y se sincroniza entre pestañas.
export const $cart = persistentAtom<CartLine[]>('unicum:cart', [], {
  encode: JSON.stringify,
  decode: decodeCart,
});

export const $cartOpen = atom(false);
export const $lastAdded = atom<{ name: string; at: number } | null>(null);

export function addToCart(line: CartLine, name: string): void {
  $cart.set(addLine($cart.get(), line));
  $lastAdded.set({ name, at: Date.now() });
}

export function updateQty(key: string, qty: number): void {
  $cart.set(setQty($cart.get(), key, qty));
}

export function removeFromCart(key: string): void {
  $cart.set(removeLine($cart.get(), key));
}

export function clearCart(): void {
  $cart.set([]);
}

export function pruneCart(validIds: Set<string>): void {
  const current = $cart.get();
  const pruned = pruneLines(current, validIds);
  if (pruned.length !== current.length) $cart.set(pruned);
}
```

- [ ] **Step 5: Correr y ver que pasa**

Run: `npx vitest run tests/unit/cart.test.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A .
git commit -m "feat: lógica y estado persistente del carrito

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Pedido, mensaje y canal de WhatsApp

**Files:**
- Create: `web/src/lib/order/types.ts`, `web/src/lib/order/fromCart.ts`, `web/src/lib/order/buildMessage.ts`, `web/src/lib/order/whatsapp.ts`, `web/src/lib/order/index.ts`, `web/src/data/site.json`
- Test: `web/tests/unit/order.test.ts`

**Interfaces:**
- Consumes: `CartLine`, `lineKey` (Task 4); `unitPrice` (Task 2); tipo `Pricing` (Task 2).
- Produces:
  - `types.ts`: `OrderItem`, `CatalogOrder`, `CustomOrder`, `Order`, `OrderChannel` (formas de abajo).
  - `fromCart.ts`: `CartProduct = { name: string; editionName: string; garment: string; garmentLabel: string; thumb: string; priceOverride?: number }`, `CartLookup = { products: Record<string, CartProduct>; pricing: Pricing; colorLabels: Record<string, string> }`, `ResolvedLine = OrderItem & { key: string; thumb: string }`, `resolveLine(line, lookup): ResolvedLine | null`, `orderFromCart(lines, lookup, now?: Date): CatalogOrder`.
  - `buildMessage.ts`: `buildMessage(order: Order, greeting?: string): string`.
  - `whatsapp.ts`: `whatsappUrl(phone: string, text: string): string`, `createWhatsAppChannel(phone: string, greeting: string, open?: (url: string) => void): OrderChannel`.
  - `index.ts`: `orderChannel: OrderChannel` (el canal activo del sitio).

- [ ] **Step 1: Crear los datos del sitio**

`web/src/data/site.json`:
```json
{
  "brand": "UNICUM",
  "whatsapp": "5491131514981",
  "whatsappGreeting": "Hola Unicum!"
}
```

- [ ] **Step 2: Escribir los tipos**

`web/src/lib/order/types.ts`:
```ts
// Contrato del pedido: el panel futuro guarda exactamente esto.
export type OrderItem = {
  productId: string;
  name: string;
  edition: string;
  garment: string;
  color: string;
  size: string;
  qty: number;
  unitPrice: number;
};

export type CatalogOrder = {
  kind: 'catalog';
  createdAt: string;
  items: OrderItem[];
  total: number;
};

export type CustomOrder = {
  kind: 'custom';
  createdAt: string;
  garment: string;
  color: string;
  size: string;
  zones: string[];
  notes?: string;
};

export type Order = CatalogOrder | CustomOrder;

// Hoy: WhatsApp. Mañana: guardar en la base y después WhatsApp.
export interface OrderChannel {
  send(order: Order): Promise<void>;
}
```

- [ ] **Step 3: Escribir el test (falla)**

`web/tests/unit/order.test.ts`:
```ts
import { describe, it, expect, vi } from 'vitest';
import { orderFromCart, resolveLine, type CartLookup } from '../../src/lib/order/fromCart';
import { buildMessage } from '../../src/lib/order/buildMessage';
import { whatsappUrl, createWhatsAppChannel } from '../../src/lib/order/whatsapp';
import type { CustomOrder } from '../../src/lib/order/types';

const lookup: CartLookup = {
  products: {
    'scaloneta-05': { name: 'Dibu Dibu', editionName: 'Edición Scaloneta', garment: 'remera', garmentLabel: 'Remera', thumb: '/t.webp' },
    'eterno-04': { name: 'Indio 1949', editionName: 'Edición Eterno', garment: 'buzo', garmentLabel: 'Buzo', thumb: '/u.webp' },
  },
  pricing: { remera: { base: 30000, special: { XXL: 34000 } }, buzo: { base: 25000 } },
  colorLabels: { negro: 'Negro', gris: 'Gris' },
};
const now = new Date('2026-09-29T12:00:00Z');

describe('orderFromCart', () => {
  it('arma ítems con etiquetas, precio por talle y total', () => {
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'XXL', qty: 2 },
      { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
    ], lookup, now);
    expect(order).toEqual({
      kind: 'catalog',
      createdAt: '2026-09-29T12:00:00.000Z',
      items: [
        { productId: 'scaloneta-05', name: 'Dibu Dibu', edition: 'Edición Scaloneta', garment: 'Remera', color: 'Negro', size: 'XXL', qty: 2, unitPrice: 34000 },
        { productId: 'eterno-04', name: 'Indio 1949', edition: 'Edición Eterno', garment: 'Buzo', color: 'Gris', size: 'L', qty: 1, unitPrice: 25000 },
      ],
      total: 93000,
    });
  });
  it('ignora productos que ya no existen', () => {
    expect(resolveLine({ productId: 'borrado', color: 'negro', size: 'M', qty: 1 }, lookup)).toBeNull();
    expect(orderFromCart([{ productId: 'borrado', color: 'negro', size: 'M', qty: 1 }], lookup, now).items).toEqual([]);
  });
});

describe('buildMessage', () => {
  it('pedido del catálogo con precios', () => {
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 2 },
      { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
    ], lookup, now);
    expect(buildMessage(order)).toBe(
      'Hola Unicum! Quiero consultar por:\n'
      + '• Dibu Dibu (Edición Scaloneta), remera, color negro, talle M ×2, $60.000\n'
      + '• Indio 1949 (Edición Eterno), buzo, color gris, talle L ×1, $25.000\n'
      + 'Total estimado: $85.000',
    );
  });
  it('si hay precios provisorios (0) no muestra montos ni total', () => {
    const provisorio = { ...lookup, pricing: { remera: { base: 0 }, buzo: { base: 25000 } } };
    const order = orderFromCart([
      { productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 },
      { productId: 'eterno-04', color: 'gris', size: 'L', qty: 1 },
    ], provisorio, now);
    const text = buildMessage(order);
    expect(text).not.toContain('$');
    expect(text).not.toContain('Total');
  });
  it('pedido personalizado', () => {
    const order: CustomOrder = { kind: 'custom', createdAt: now.toISOString(), garment: 'Buzo', color: 'Negro', size: 'L', zones: ['Frente', 'Espalda'] };
    expect(buildMessage(order)).toBe(
      'Hola Unicum! Quiero mi diseño personalizado:\n'
      + 'Buzo, color negro, talle L, estampa: frente + espalda.\n'
      + 'Te paso mi diseño en PNG por acá.',
    );
  });
  it('pedido personalizado con notas', () => {
    const order: CustomOrder = { kind: 'custom', createdAt: now.toISOString(), garment: 'Remera', color: 'Blanco', size: 'M', zones: ['Frente'], notes: 'Letras doradas' };
    expect(buildMessage(order)).toContain('\nNotas: Letras doradas\n');
  });
});

describe('WhatsApp', () => {
  it('codifica tildes, ñ, comillas, & , # y emojis', () => {
    const text = 'Año "Ñandú" & #1 ⭐ ×2';
    const url = whatsappUrl('5491131514981', text);
    expect(url.startsWith('https://wa.me/5491131514981?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(text);
    expect(url.split('?text=')[1]).not.toMatch(/[ "&#]/);
  });
  it('el canal abre el link con el mensaje', async () => {
    const open = vi.fn();
    const channel = createWhatsAppChannel('5491131514981', 'Hola Unicum!', open);
    await channel.send(orderFromCart([{ productId: 'scaloneta-05', color: 'negro', size: 'M', qty: 1 }], lookup, now));
    expect(open).toHaveBeenCalledOnce();
    const url = open.mock.calls[0][0] as string;
    expect(decodeURIComponent(url.split('?text=')[1])).toContain('• Dibu Dibu (Edición Scaloneta)');
  });
});
```

- [ ] **Step 4: Correr y ver que falla**

Run: `npx vitest run tests/unit/order.test.ts`
Expected: FAIL (faltan los módulos).

- [ ] **Step 5: Implementar**

`web/src/lib/order/fromCart.ts`:
```ts
import { lineKey, type CartLine } from '../cart/cart';
import { unitPrice } from '../pricing';
import type { Pricing } from '../schema';
import type { CatalogOrder, OrderItem } from './types';

export type CartProduct = {
  name: string;
  editionName: string;
  garment: string;
  garmentLabel: string;
  thumb: string;
  priceOverride?: number;
};

export type CartLookup = {
  products: Record<string, CartProduct>;
  pricing: Pricing;
  colorLabels: Record<string, string>;
};

export type ResolvedLine = OrderItem & { key: string; thumb: string };

// Los precios siempre salen de los datos actuales, nunca de lo guardado.
export function resolveLine(line: CartLine, lookup: CartLookup): ResolvedLine | null {
  const product = lookup.products[line.productId];
  if (!product) return null;
  return {
    key: lineKey(line),
    thumb: product.thumb,
    productId: line.productId,
    name: product.name,
    edition: product.editionName,
    garment: product.garmentLabel,
    color: lookup.colorLabels[line.color] ?? line.color,
    size: line.size,
    qty: line.qty,
    unitPrice: unitPrice(lookup.pricing[product.garment], line.size, product.priceOverride),
  };
}

export function orderFromCart(lines: CartLine[], lookup: CartLookup, now: Date = new Date()): CatalogOrder {
  const items: OrderItem[] = lines
    .map((l) => resolveLine(l, lookup))
    .filter((l): l is ResolvedLine => l !== null)
    .map(({ key: _key, thumb: _thumb, ...item }) => item);
  return {
    kind: 'catalog',
    createdAt: now.toISOString(),
    items,
    total: items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0),
  };
}
```

`web/src/lib/order/buildMessage.ts`:
```ts
import { formatPrice } from '../pricing';
import type { Order } from './types';

const lower = (s: string) => s.toLocaleLowerCase('es-AR');
const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('es-AR') + s.slice(1);

export function buildMessage(order: Order, greeting = 'Hola Unicum!'): string {
  if (order.kind === 'custom') {
    const lines = [
      `${greeting} Quiero mi diseño personalizado:`,
      `${capitalize(order.garment)}, color ${lower(order.color)}, talle ${order.size}, estampa: ${order.zones.map(lower).join(' + ')}.`,
    ];
    if (order.notes) lines.push(`Notas: ${order.notes}`);
    lines.push('Te paso mi diseño en PNG por acá.');
    return lines.join('\n');
  }

  // Con algún precio provisorio (0) no se mandan montos.
  const showPrices = order.items.every((i) => i.unitPrice > 0);
  const lines = [`${greeting} Quiero consultar por:`];
  for (const i of order.items) {
    const price = showPrices ? `, ${formatPrice(i.unitPrice * i.qty)}` : '';
    lines.push(`• ${i.name} (${i.edition}), ${lower(i.garment)}, color ${lower(i.color)}, talle ${i.size} ×${i.qty}${price}`);
  }
  if (showPrices && order.items.length) lines.push(`Total estimado: ${formatPrice(order.total)}`);
  return lines.join('\n');
}
```

`web/src/lib/order/whatsapp.ts`:
```ts
import { buildMessage } from './buildMessage';
import type { OrderChannel } from './types';

export function whatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function createWhatsAppChannel(
  phone: string,
  greeting: string,
  open: (url: string) => void = (url) => { window.open(url, '_blank', 'noopener'); },
): OrderChannel {
  return {
    // Abrir sin await previo: si no, el navegador bloquea la ventana nueva.
    // Un canal futuro que guarde primero en la base debería navegar con location.href.
    async send(order) {
      open(whatsappUrl(phone, buildMessage(order, greeting)));
    },
  };
}
```

`web/src/lib/order/index.ts`:
```ts
import site from '../../data/site.json';
import { createWhatsAppChannel } from './whatsapp';
import type { OrderChannel } from './types';

export const orderChannel: OrderChannel = createWhatsAppChannel(site.whatsapp, site.whatsappGreeting);
```

- [ ] **Step 6: Correr y ver que pasa**

Run: `npx vitest run tests/unit/order.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add -A .
git commit -m "feat: pedido, mensaje y canal de WhatsApp

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Contenido: fotos, ediciones, productos, precios y opciones

**Files:**
- Create: `web/src/assets/products/{scaloneta,eterno,bohemia,mini,padres}/*.png` (copias), `web/src/assets/brand/{Logo.png,Inicio.png,Coleccion.png,Historia.png,Ustedes.png,Contacto.png}`, `web/public/favicon.png`
- Create: `web/src/content/editions/{scaloneta,eterno,bohemia,mini,padres}.json`, `web/src/content/products/{scaloneta,eterno,bohemia,mini,padres}.json`, `web/src/data/options.json`, `web/src/data/pricing.json`
- Create: `web/src/lib/catalog.ts`
- Test: `web/tests/unit/catalog-data.test.ts`

**Interfaces:**
- Consumes: `validateCatalog` (Task 3), tipos de `schema.ts`.
- Produces (`catalog.ts`): `getCatalog(): Catalog` (validado, en caché), `visibleEditions(c): Edition[]` (visibles y con al menos un producto visible), `productsOf(c, slug): Product[]` (visibles), `garmentsInUse(c): GarmentOption[]` (en el orden de `options.json`, solo las prendas con algún producto visible), `draftSummary(c): { drafts: number; unpriced: string[] }`.

- [ ] **Step 1: Copiar las fotos y los íconos**

Desde `web/`:
```bash
mkdir -p src/assets/products/{scaloneta,eterno,bohemia,mini,padres} src/assets/brand
cp ../Gallery/img/scaloneta/*.png src/assets/products/scaloneta/
cp ../Gallery/img/eterno/*.png src/assets/products/eterno/
cp ../Gallery/img/atlanta/*.png src/assets/products/bohemia/
cp ../Gallery/img/mini/*.png src/assets/products/mini/
cp ../Gallery/img/padres/*.png src/assets/products/padres/
cp ../img/Logo.png ../icons/{Inicio,Coleccion,Historia,Ustedes,Contacto}.png src/assets/brand/
node -e "require('sharp')('src/assets/brand/Logo.png').resize(64,64,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).png().toFile('public/favicon.png')"
rm -f public/favicon.svg public/favicon.ico
ls src/assets/products/* | wc -l
```
Expected: 62 fotos en total (8 bohemia, 12 eterno, 11 mini, 6 padres, 25 scaloneta).

- [ ] **Step 2: Opciones y precios**

`web/src/data/options.json`:
```json
{
  "garments": [
    { "id": "remera", "label": "Remera", "plural": "Remeras", "defaultColors": ["negro", "blanco"], "defaultSizes": ["S", "M", "L", "XL", "XXL", "XXXL"] },
    { "id": "buzo", "label": "Buzo", "plural": "Buzos", "defaultColors": ["negro", "gris"], "defaultSizes": ["S", "M", "L", "XL", "XXL", "XXXL"] },
    { "id": "musculosa", "label": "Musculosa", "plural": "Musculosas", "defaultColors": ["negro", "blanco"], "defaultSizes": ["S", "M", "L", "XL", "XXL"] },
    { "id": "conjunto", "label": "Conjunto", "plural": "Conjuntos", "defaultColors": ["negro"], "defaultSizes": ["S", "M", "L", "XL", "XXL"] },
    { "id": "remera-nino", "label": "Remera niño/a", "plural": "Niños", "defaultColors": ["blanco", "negro"], "defaultSizes": ["2", "4", "6", "8", "10", "12", "14"] },
    { "id": "body", "label": "Body bebé", "plural": "Bebés", "defaultColors": ["blanco"], "defaultSizes": ["0-3M", "3-6M", "6-9M", "9-12M", "12-18M"] }
  ],
  "colors": [
    { "id": "negro", "label": "Negro", "hex": "#0b0b0b" },
    { "id": "blanco", "label": "Blanco", "hex": "#f4f4f4" },
    { "id": "gris", "label": "Gris", "hex": "#5f5f63" },
    { "id": "azul", "label": "Azul", "hex": "#1d3b8f" },
    { "id": "celeste", "label": "Celeste", "hex": "#75aadb" },
    { "id": "rojo", "label": "Rojo", "hex": "#c1121f" },
    { "id": "verde", "label": "Verde", "hex": "#1b7a3d" },
    { "id": "beige", "label": "Beige", "hex": "#d8c7a6" }
  ],
  "printZones": [
    { "id": "frente", "label": "Frente" },
    { "id": "espalda", "label": "Espalda" },
    { "id": "pecho", "label": "Pecho chico" },
    { "id": "manga", "label": "Manga" }
  ]
}
```

`web/src/data/pricing.json` (todo en 0 = provisorio, lo completa el dueño):
```json
{
  "remera": { "base": 0, "special": { "XXL": 0, "XXXL": 0 } },
  "buzo": { "base": 0, "special": { "XXL": 0, "XXXL": 0 } },
  "musculosa": { "base": 0 },
  "conjunto": { "base": 0 },
  "remera-nino": { "base": 0 },
  "body": { "base": 0 }
}
```
Nota: con `special` en 0 el precio especial también es provisorio (`$ —`), que es lo correcto hasta que se carguen los reales.

- [ ] **Step 3: Ediciones (textos del sitio actual, con los errores de tipeo corregidos)**

`web/src/content/editions/scaloneta.json`:
```json
{
  "slug": "scaloneta",
  "name": "Edición Scaloneta",
  "tagline": "De las malas aprendimos, con la tercera nos consagramos. ⭐⭐⭐",
  "description": "Llevá en el pecho el orgullo de ser argentinos. Honramos el pasado, festejamos el presente y ya estamos soñando con lo que viene. No es una prenda, es la piel de los que eligen creer siempre.",
  "order": 1
}
```

`web/src/content/editions/eterno.json`:
```json
{
  "slug": "eterno",
  "name": "Edición Eterno",
  "tagline": "En mi familia crecimos escuchando al Indio.",
  "description": "Presente en todos los eventos, alegrías y momentos desbordantes. Ahora también presente en nuestros corazones y en nuestra alma. Te vamos a extrañar.",
  "order": 2
}
```

`web/src/content/editions/bohemia.json`:
```json
{
  "slug": "bohemia",
  "name": "Edición Bohemia",
  "tagline": "Villa Crespo en el pecho y el alma en el tablón.",
  "description": "No son solo dos colores: es el barrio, es la historia y es esa fidelidad que no sabe de resultados. Esta edición de Unicum es para los que caminan por Humboldt con la frente en alto. Calidad premium para la pasión más auténtica de Buenos Aires. ¡Llevá el orgullo bohemio a todos lados!",
  "order": 3
}
```

`web/src/content/editions/mini.json`:
```json
{
  "slug": "mini",
  "name": "Edición Mini",
  "tagline": "El verdadero \"elijo creer\" arranca desde la cuna.",
  "description": "Porque el amor por los colores se lleva desde el primer día y la pasión no entiende de edades. Ropa para que vivan su primer mundial con los colores en la piel.",
  "order": 4
}
```

`web/src/content/editions/padres.json`:
```json
{
  "slug": "padres",
  "name": "Edición Padres Únicos",
  "tagline": "De generación en generación.",
  "description": "La misma camiseta, la misma locura. ¡Feliz día a los papás que nos hicieron futboleros!",
  "order": 5
}
```

- [ ] **Step 4: Productos (mirando cada foto)**

Para **cada** una de las 62 fotos, abrirla con la herramienta Read y cargar un producto en `web/src/content/products/<edicion>.json`. El archivo es un array ordenado por número de foto.

Reglas:
- `id`: `<edicion>-<nn>` con el número de la foto en dos dígitos (`scaloneta-05` para `5.png`).
- `name`: nombre corto y descriptivo del diseño según lo que se ve (por ejemplo "Dibu Dibu" o "Indio 1949 ∞"). Máximo unas 4 palabras, sin repetir el nombre de la edición.
- `garment`: el `id` de `options.json` que corresponde a la prenda de la foto (remera, buzo, musculosa, conjunto, remera-nino o body).
- `colors`: solo el color de prenda que se ve en la foto, usando un `id` de `options.json`. Si no encaja con ninguno, el más cercano.
- `sizes`: omitir (se usan los de la prenda), salvo que la foto sea claramente de bebé o de niño y la prenda elegida no lo refleje.
- `images`: `["<edicion>/<n>.png"]`.
- `draft: true` en todos (los nombres los propuse yo).
- Si una foto **no es un producto** (portada, collage, texto solo, foto repetida), cargarla igual con `"visible": false` y un nombre que explique por qué, por ejemplo "Portada (no es producto)".

Ejemplo, `web/src/content/products/scaloneta.json` (el primer elemento que se ve acá es un ejemplo del formato; los valores reales salen de mirar cada foto):
```json
[
  { "id": "scaloneta-05", "edition": "scaloneta", "name": "Dibu Dibu", "garment": "remera", "colors": ["negro"], "images": ["scaloneta/5.png"], "draft": true }
]
```

- [ ] **Step 5: Cargador del catálogo**

`web/src/lib/catalog.ts`:
```ts
import options from '../data/options.json';
import pricing from '../data/pricing.json';
import site from '../data/site.json';
import type { Catalog, Edition, GarmentOption, Product } from './schema';
import { validateCatalog } from './validate';

const editionFiles = import.meta.glob('/src/content/editions/*.json', { eager: true, import: 'default' });
const productFiles = import.meta.glob('/src/content/products/*.json', { eager: true, import: 'default' });
const imageFiles = import.meta.glob('/src/assets/products/**/*.{png,jpg,jpeg,webp}');
const IMAGE_ROOT = '/src/assets/products/';
const imagePaths = new Set(Object.keys(imageFiles).map((k) => k.slice(IMAGE_ROOT.length)));

let cached: Catalog | undefined;

// Lee y valida todo. Si algo está mal cargado, el build se frena con la lista de errores.
export function getCatalog(): Catalog {
  cached ??= validateCatalog(
    {
      editions: Object.values(editionFiles),
      products: Object.values(productFiles).flatMap((file) => (Array.isArray(file) ? file : [file])),
      pricing,
      options,
      site,
    },
    (path) => imagePaths.has(path),
  );
  return cached;
}

export function productsOf(catalog: Catalog, editionSlug: string): Product[] {
  return catalog.products.filter((p) => p.visible && p.edition === editionSlug);
}

export function visibleEditions(catalog: Catalog): Edition[] {
  return catalog.editions.filter((e) => e.visible && productsOf(catalog, e.slug).length > 0);
}

export function garmentsInUse(catalog: Catalog): GarmentOption[] {
  const visibleSlugs = new Set(visibleEditions(catalog).map((e) => e.slug));
  const used = new Set(catalog.products.filter((p) => p.visible && visibleSlugs.has(p.edition)).map((p) => p.garment));
  return catalog.options.garments.filter((g) => used.has(g.id));
}

export function draftSummary(catalog: Catalog): { drafts: number; unpriced: string[] } {
  const inUse = garmentsInUse(catalog);
  return {
    drafts: catalog.products.filter((p) => p.visible && p.draft).length,
    unpriced: inUse.filter((g) => {
      const entry = catalog.pricing[g.id];
      return !entry || entry.base <= 0 || Object.values(entry.special ?? {}).some((v) => v <= 0);
    }).map((g) => g.plural),
  };
}
```

- [ ] **Step 6: Test sobre los datos reales**

`web/tests/unit/catalog-data.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { getCatalog, visibleEditions, productsOf, garmentsInUse } from '../../src/lib/catalog';

describe('datos reales del catálogo', () => {
  it('validan sin errores', () => {
    expect(() => getCatalog()).not.toThrow();
  });
  it('las 5 ediciones tienen productos visibles', () => {
    const c = getCatalog();
    const editions = visibleEditions(c);
    expect(editions.map((e) => e.slug)).toEqual(['scaloneta', 'eterno', 'bohemia', 'mini', 'padres']);
    for (const e of editions) expect(productsOf(c, e.slug).length).toBeGreaterThan(0);
  });
  it('las 62 fotos están cargadas', () => {
    expect(getCatalog().products).toHaveLength(62);
  });
  it('hay más de un tipo de prenda para filtrar', () => {
    expect(garmentsInUse(getCatalog()).length).toBeGreaterThan(1);
  });
});
```

Run: `npx vitest run`
Expected: PASS (todos los tests unitarios). Si falla la validación, el mensaje dice exactamente qué dato corregir.

- [ ] **Step 7: Commit**

```bash
git add -A .
git commit -m "feat: fotos, ediciones, productos propuestos, precios y opciones

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Estilos base y layout (nav, fondo, preloader, WhatsApp, footer)

**Files:**
- Create: `web/src/styles/tokens.css`, `web/src/styles/global.css`, `web/src/scripts/reveal.ts`
- Create: `web/src/layouts/BaseLayout.astro`, `web/src/components/{Nav,Background,Preloader,WhatsAppFloat,Footer}.astro`
- Create: `web/src/pages/nosotros.astro`, `web/src/pages/personalizado.astro`, `web/src/pages/preguntas-frecuentes.astro` (provisorias)
- Modify: `web/src/pages/index.astro` (provisoria hasta Task 8)

**Interfaces:**
- Consumes: `site.json`, `whatsappUrl` (Task 5), íconos de `src/assets/brand`.
- Produces: `BaseLayout` con props `{ title: string; description?: string }` y un `<slot />` para el contenido de la página. El atributo `data-reveal` en cualquier elemento lo hace entrar con fade, subida y blur al aparecer en pantalla. Clases globales: `.sr-only`, `.page` (contenedor `main` con el espacio para el nav).

- [ ] **Step 1: Tokens de diseño**

`web/src/styles/tokens.css`:
```css
:root {
  --color-bg: #050505;
  --color-text: #ffffff;
  --color-muted: rgba(255, 255, 255, 0.72);
  --violet: #3d0066;
  --blue: #0022ff;
  --magenta: #ff0066;
  --grad-brand: linear-gradient(90deg, #973bed, #007cff, #ffc800, #ff00ff, #00e0ed, #00da72, #973bed);
  --grad-preloader: linear-gradient(135deg, #12001f, #29004d, #001e8f);
  --glass: rgba(255, 255, 255, 0.08);
  --glass-hover: rgba(255, 255, 255, 0.14);
  --border: rgba(255, 255, 255, 0.15);
  --panel: linear-gradient(180deg, rgba(8, 8, 14, 0.86), rgba(18, 8, 33, 0.97));
  --accent-glow: 0 18px 30px rgba(0, 34, 255, 0.18);

  --font-display: "Bebas Neue", sans-serif;
  --font-serif: "Artifika", serif;
  --font-body: "Roboto", system-ui, sans-serif;
  --font-logo: "Cinzel", serif;

  --radius-sm: 12px;
  --radius-md: 18px;
  --radius-lg: 25px;
  --radius-pill: 999px;
  --shadow-card: 0 20px 40px rgba(0, 0, 0, 0.28);
  --shadow-card-hover: 0 30px 50px rgba(0, 0, 0, 0.38);
  --ease-out: cubic-bezier(0.2, 0.7, 0.2, 1);

  --nav-w: 100px;
  --gutter: clamp(16px, 4vw, 48px);

  --z-nav: 900;
  --z-float: 950;
  --z-cart: 1000;
  --z-preloader: 2000;
}
```

- [ ] **Step 2: Estilos globales y animación de entrada**

`web/src/styles/global.css`:
```css
@import "./tokens.css";

*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
html { color-scheme: dark; -webkit-text-size-adjust: 100%; }
body {
  min-height: 100vh;
  font-family: var(--font-body);
  background: var(--color-bg);
  color: var(--color-text);
  line-height: 1.5;
  overflow-x: hidden;
}
img, svg, video { display: block; max-width: 100%; }
button, input { font: inherit; color: inherit; }
button { cursor: pointer; }
a { color: inherit; }
[hidden] { display: none !important; }

h1, h3 { font-family: var(--font-display); font-weight: 400; letter-spacing: 0.2em; }
h2 { font-family: var(--font-serif); font-weight: 400; }

:focus-visible { outline: 2px solid #b66fff; outline-offset: 3px; }

.sr-only {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}

.page {
  min-height: 100vh;
  padding: 120px var(--gutter) 80px calc(var(--nav-w) + 60px);
  max-width: 1600px;
  margin-inline: auto;
}

@media (max-width: 900px) {
  .page { padding: 110px var(--gutter) 64px; }
}

/* Entrada con scroll: solo si hay JS, así sin JS todo se ve igual. */
.js [data-reveal] {
  opacity: 0;
  transform: translateY(40px);
  filter: blur(6px);
  transition: opacity 0.9s var(--ease-out), transform 0.9s var(--ease-out), filter 0.9s var(--ease-out);
}
.js [data-reveal].is-visible { opacity: 1; transform: none; filter: none; }

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; }
  .js [data-reveal] { transform: none; filter: none; }
}
```

`web/src/scripts/reveal.ts`:
```ts
const elements = document.querySelectorAll<HTMLElement>('[data-reveal]');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reduce || !('IntersectionObserver' in window)) {
  elements.forEach((el) => el.classList.add('is-visible'));
} else {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });
  elements.forEach((el) => observer.observe(el));
}
```

- [ ] **Step 3: Fondo (mismo look, sin `filter: blur` animado)**

`web/src/components/Background.astro`:
```astro
<div class="bg" aria-hidden="true">
  <span class="bg__blob bg__blob--violet"></span>
  <span class="bg__blob bg__blob--blue"></span>
  <span class="bg__blob bg__blob--magenta"></span>
</div>

<style>
  .bg { position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; background: var(--color-bg); }
  .bg__blob {
    position: absolute;
    width: 80vmax;
    height: 80vmax;
    border-radius: 50%;
    opacity: 0.6;
    will-change: transform;
    animation: drift 24s ease-in-out infinite alternate;
  }
  .bg__blob--violet { background: radial-gradient(closest-side, var(--violet), transparent); top: -30vmax; left: -25vmax; }
  .bg__blob--blue { background: radial-gradient(closest-side, var(--blue), transparent); top: -25vmax; right: -35vmax; opacity: 0.45; animation-delay: -8s; }
  .bg__blob--magenta { background: radial-gradient(closest-side, var(--magenta), transparent); bottom: -45vmax; left: 10vmax; opacity: 0.4; animation-delay: -16s; }
  @keyframes drift { to { transform: translate3d(6vmax, 4vmax, 0) scale(1.15) rotate(8deg); } }
  @media (prefers-reduced-motion: reduce) { .bg__blob { animation: none; } }
</style>
```

- [ ] **Step 4: Preloader (sin espera fija, una vez por sesión)**

`web/src/components/Preloader.astro`:
```astro
---
const letters = 'UNICUM'.split('');
---
<div id="preloader" aria-hidden="true">
  <p class="preloader__word">{letters.map((l) => <span>{l}</span>)}</p>
</div>

<style>
  #preloader {
    position: fixed; inset: 0; z-index: var(--z-preloader);
    display: grid; place-items: center;
    background: var(--grad-preloader);
    transition: opacity 0.6s ease, visibility 0s linear 0.6s;
  }
  :global(.seen) #preloader { display: none; }
  #preloader.is-hidden { opacity: 0; visibility: hidden; }
  .preloader__word {
    font-family: var(--font-display);
    font-size: clamp(2.5rem, 10vw, 5rem);
    letter-spacing: 0.25em;
    background: var(--grad-brand);
    background-size: 400%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: gradient-move 6s linear infinite, pulse 2s ease-in-out infinite;
  }
  @keyframes gradient-move { to { background-position: 400%; } }
  @keyframes pulse {
    50% { transform: scale(1.06); filter: drop-shadow(0 0 30px rgba(255, 255, 255, 0.4)); }
  }
</style>

<script>
  const el = document.getElementById('preloader');
  if (el && !document.documentElement.classList.contains('seen')) {
    const minTime = new Promise((r) => setTimeout(r, 700));
    const fonts = Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1500))]);
    Promise.all([minTime, fonts]).then(() => {
      el.classList.add('is-hidden');
      try { sessionStorage.setItem('unicum:seen', '1'); } catch { /* modo privado */ }
    });
  }
</script>
```

- [ ] **Step 5: Nav (portado del sitio actual, con los links nuevos)**

`web/src/components/Nav.astro`:
```astro
---
import { Image } from 'astro:assets';
import logo from '../assets/brand/Logo.png';
import iconShop from '../assets/brand/Coleccion.png';
import iconCustom from '../assets/brand/Ustedes.png';
import iconAbout from '../assets/brand/Historia.png';

const links = [
  { href: '/', label: 'Shop', icon: iconShop },
  { href: '/personalizado', label: 'Personalizá', icon: iconCustom },
  { href: '/nosotros', label: 'Nosotros', icon: iconAbout },
  { href: '/preguntas-frecuentes', label: 'Preguntas', icon: null },
];
const path = Astro.url.pathname.replace(/\/$/, '') || '/';
---
<nav class="nav" aria-label="Principal">
  <a class="nav__logo" href="/" aria-label="UNICUM, ir al Shop">
    <Image src={logo} alt="" width={96} class="nav__logo-short" loading="eager" />
    <span class="nav__logo-full">Unicum</span>
  </a>
  <ul class="nav__menu">
    {links.map((link) => (
      <li>
        <a href={link.href} class="nav__link" aria-current={path === link.href ? 'page' : undefined}>
          {link.icon ? (
            <Image src={link.icon} alt="" width={30} height={30} class="nav__icon" />
          ) : (
            <svg class="nav__icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"></path>
              <path d="M12 17h.01"></path>
            </svg>
          )}
          <span class="nav__label">{link.label}</span>
        </a>
      </li>
    ))}
  </ul>
</nav>

<style>
  .nav {
    position: fixed; top: 50%; left: 20px; transform: translateY(-50%);
    z-index: var(--z-nav);
    width: var(--nav-w);
    padding: 26px 18px;
    display: flex; flex-direction: column; gap: 28px;
    background: var(--glass);
    border: 1px solid var(--border);
    border-radius: 32px;
    backdrop-filter: blur(24px);
    -webkit-backdrop-filter: blur(24px);
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.28);
    overflow: hidden;
    transition: width 0.35s ease, padding 0.35s ease;
  }
  .nav:hover, .nav:focus-within { width: 260px; padding: 30px 24px; }

  .nav__logo { display: flex; align-items: center; justify-content: center; min-height: 40px; text-decoration: none; }
  .nav__logo-short { width: 64px; height: auto; transition: opacity 0.25s ease, max-width 0.25s ease; }
  .nav__logo-full {
    font-family: var(--font-logo); font-weight: 500; font-size: 2.4rem; line-height: 1;
    max-width: 0; opacity: 0; overflow: hidden; white-space: nowrap;
    transition: max-width 0.25s ease 0.1s, opacity 0.25s ease 0.1s;
  }
  .nav:hover .nav__logo-short, .nav:focus-within .nav__logo-short { max-width: 0; opacity: 0; }
  .nav:hover .nav__logo-full, .nav:focus-within .nav__logo-full { max-width: 200px; opacity: 1; }

  .nav__menu { list-style: none; display: flex; flex-direction: column; gap: 12px; }
  .nav__link {
    position: relative; display: flex; align-items: center; min-height: 52px; padding: 14px;
    border-radius: var(--radius-md); text-decoration: none;
    transition: transform 0.35s ease, background 0.35s ease, box-shadow 0.35s ease;
  }
  .nav__link:hover, .nav__link[aria-current="page"] {
    background: linear-gradient(90deg, rgba(0, 34, 255, 0.18), rgba(0, 34, 255, 0.08));
    box-shadow: var(--accent-glow);
  }
  .nav__link:hover { transform: translateX(8px); }
  .nav__icon { width: 30px; height: 30px; flex-shrink: 0; object-fit: contain; }
  .nav__label {
    margin-left: 12px; max-width: 0; opacity: 0; overflow: hidden; white-space: nowrap;
    transition: max-width 0.25s ease 0.1s, opacity 0.25s ease 0.1s;
  }
  .nav:hover .nav__label, .nav:focus-within .nav__label { max-width: 160px; opacity: 1; }

  @media (max-width: 900px) {
    .nav, .nav:hover, .nav:focus-within {
      top: 0; left: 0; transform: none; width: 100%;
      padding: 10px 76px 10px var(--gutter);
      flex-direction: row; align-items: center; gap: 12px;
      border-radius: 0; border-width: 0 0 1px; box-shadow: none; transition: none;
    }
    .nav__logo { display: none; }
    .nav__menu { flex-direction: row; gap: 6px; }
    .nav__link { min-height: 44px; padding: 7px; }
    .nav__link:hover { transform: none; }
    .nav__label, .nav:hover .nav__label, .nav:focus-within .nav__label { display: none; }
  }
</style>
```

- [ ] **Step 6: WhatsApp flotante y footer**

`web/src/components/WhatsAppFloat.astro`:
```astro
---
import { Image } from 'astro:assets';
import icon from '../assets/brand/Contacto.png';
import site from '../data/site.json';
import { whatsappUrl } from '../lib/order/whatsapp';

const href = whatsappUrl(site.whatsapp, `${site.whatsappGreeting} Quiero consultar sobre sus prendas.`);
---
<a class="wa" href={href} target="_blank" rel="noopener noreferrer" aria-label="Escribinos por WhatsApp">
  <Image src={icon} alt="" width={36} height={36} />
</a>

<style>
  .wa {
    position: fixed; right: 24px; bottom: 24px; z-index: var(--z-float);
    width: 68px; height: 68px; border-radius: 50%;
    display: grid; place-items: center;
    background: #25d366;
    box-shadow: 0 12px 30px rgba(37, 211, 102, 0.35);
    transition: transform 0.25s ease, box-shadow 0.25s ease;
  }
  .wa:hover { transform: scale(1.08); box-shadow: 0 16px 36px rgba(37, 211, 102, 0.45); }
  .wa img { filter: brightness(0) invert(1); }
  @media (max-width: 900px) { .wa { width: 58px; height: 58px; right: 16px; bottom: 16px; } }
</style>
```

`web/src/components/Footer.astro`:
```astro
<footer class="footer">
  <p class="footer__brand">UNICUM</p>
  <p class="footer__tag">Diseño. Exclusividad. Identidad. Hecho en Argentina.</p>
  <p class="footer__copy">© 2026 UNICUM. Todos los derechos reservados.</p>
</footer>

<style>
  .footer {
    padding: 64px var(--gutter) 96px calc(var(--nav-w) + 60px);
    text-align: center;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    display: grid; gap: 8px;
  }
  .footer__brand { font-family: var(--font-display); font-size: 2rem; letter-spacing: 0.2em; }
  .footer__tag { font-family: var(--font-serif); color: var(--color-muted); }
  .footer__copy { font-size: 0.85rem; color: var(--color-muted); }
  @media (max-width: 900px) { .footer { padding-left: var(--gutter); } }
</style>
```

- [ ] **Step 7: Layout base**

`web/src/layouts/BaseLayout.astro`:
```astro
---
import '../styles/global.css';
import Background from '../components/Background.astro';
import Preloader from '../components/Preloader.astro';
import Nav from '../components/Nav.astro';
import Footer from '../components/Footer.astro';
import WhatsAppFloat from '../components/WhatsAppFloat.astro';

interface Props { title: string; description?: string }
const {
  title,
  description = 'UNICUM: remeras y buzos de edición limitada. Diseño, exclusividad e identidad. Hecho en Argentina.',
} = Astro.props;
const fullTitle = title === 'Shop' ? 'UNICUM · Shop' : `${title} · UNICUM`;
---
<!doctype html>
<html lang="es-AR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{fullTitle}</title>
    <meta name="description" content={description} />
    <meta name="theme-color" content="#050505" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <script is:inline>
      document.documentElement.classList.add('js');
      try { if (sessionStorage.getItem('unicum:seen')) document.documentElement.classList.add('seen'); } catch (e) {}
    </script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Artifika&family=Bebas+Neue&family=Cinzel:wght@500&family=Roboto:wght@400;500;700&display=swap" />
  </head>
  <body>
    <Preloader />
    <Background />
    <Nav />
    <slot />
    <Footer />
    <WhatsAppFloat />
    <script>
      import '../scripts/reveal';
    </script>
  </body>
</html>
```

- [ ] **Step 8: Páginas provisorias**

`web/src/pages/nosotros.astro`:
```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="Nosotros">
  <main class="page">
    <h1 data-reveal>Nosotros</h1>
    <p data-reveal>Estamos armando esta página.</p>
  </main>
</BaseLayout>
```
`web/src/pages/personalizado.astro`:
```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="Personalizá">
  <main class="page">
    <h1 data-reveal>Personalizá</h1>
    <p data-reveal>Estamos armando esta página.</p>
  </main>
</BaseLayout>
```

`web/src/pages/preguntas-frecuentes.astro`:
```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="Preguntas frecuentes">
  <main class="page">
    <h1 data-reveal>Preguntas frecuentes</h1>
    <p data-reveal>Estamos armando esta página.</p>
  </main>
</BaseLayout>
```

`web/src/pages/index.astro` (reemplaza la de la plantilla hasta la Task 8):
```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="Shop">
  <main class="page">
    <h1 data-reveal>Shop</h1>
    <p data-reveal>Estamos armando esta página.</p>
  </main>
</BaseLayout>
```

- [ ] **Step 9: Verificar en el navegador**

```bash
npm run build
npm run dev
```
Abrir http://localhost:4321 con Playwright (MCP) en 1440×900 y en 390×844 y sacar una captura de cada tamaño. Comprobar:
- el preloader aparece y se va en menos de 2 s, y al recargar no vuelve a aparecer;
- el nav glass se expande con hover en escritorio y es una barra arriba en celular;
- se ve el fondo degradé;
- el botón de WhatsApp está abajo a la derecha;
- los 4 links navegan sin 404.

Expected: build OK, capturas coherentes con la estética del sitio viejo.

- [ ] **Step 10: Commit**

```bash
git add -A .
git commit -m "feat: layout base con nav, fondo, preloader, WhatsApp y footer

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Shop (filtros, carrusel por edición, card de producto)

**Files:**
- Create: `web/src/lib/images.ts`, `web/src/components/shop/types.ts`, `web/src/components/shop/ProductCard.tsx`, `web/src/components/shop/ProductCard.css`, `web/src/components/shop/EditionCarousel.astro`, `web/src/components/shop/Filters.astro`, `web/src/components/shop/DraftNotice.astro`
- Modify: `web/src/pages/index.astro`
- Test: `web/tests/e2e/helpers.ts`, `web/tests/e2e/shop.spec.ts`

**Interfaces:**
- Consumes: `getCatalog`, `visibleEditions`, `productsOf`, `garmentsInUse`, `draftSummary` (Task 6); `resolveOptions`, `isAvailable`, `isColorAvailable`, `firstAvailable` (Task 2); `unitPrice`, `formatPrice` (Task 2); `addToCart` (Task 4).
- Produces:
  - `images.ts`: `type ResponsiveImage = { src: string; srcset: string; sizes: string; width: number; height: number }`, `cardImage(path): Promise<ResponsiveImage>`, `thumbImage(path): Promise<string>`.
  - `types.ts`: `CardProduct`.
  - En el DOM: `[data-edition="<slug>"]` por sección, `li[data-garment="<id>"]` por producto, `[data-filter="<id>|all"]` con `aria-pressed`, `[data-shop-empty]`, `.pcard`, `.pcard__name`, `.pcard__panel`.
  - `tests/e2e/helpers.ts`: `prepare(page)` (saltea el preloader y captura `window.open` en `window.__opened`), `firstCard(page)`, `waitHydrated(locator)`.

- [ ] **Step 1: Helper de imágenes**

`web/src/lib/images.ts`:
```ts
import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/products/**/*.{png,jpg,jpeg,webp}', { eager: true });

export type ResponsiveImage = { src: string; srcset: string; sizes: string; width: number; height: number };

async function productImage(path: string, widths: number[], sizes: string): Promise<ResponsiveImage> {
  const mod = files[`/src/assets/products/${path}`];
  if (!mod) throw new Error(`Imagen no encontrada: src/assets/products/${path}`);
  const img = await getImage({ src: mod.default, widths, sizes, format: 'webp', quality: 78 });
  return { src: img.src, srcset: img.srcSet.attribute, sizes, width: mod.default.width, height: mod.default.height };
}

export const cardImage = (path: string) =>
  productImage(path, [320, 480, 640, 800], '(max-width: 640px) 78vw, 320px');

export const thumbImage = async (path: string) => (await productImage(path, [120], '60px')).src;
```

- [ ] **Step 2: Tipos de la card**

`web/src/components/shop/types.ts`:
```ts
import type { ResponsiveImage } from '../../lib/images';
import type { ColorOption, PriceEntry, Variant } from '../../lib/schema';

export type CardProduct = {
  id: string;
  name: string;
  editionName: string;
  garment: string;
  garmentLabel: string;
  image: ResponsiveImage;
  colors: ColorOption[];
  sizes: string[];
  variants?: Variant[];
  priceOverride?: number;
  price: PriceEntry | undefined;
  eager: boolean;
};
```

- [ ] **Step 3: Card de producto (isla React)**

`web/src/components/shop/ProductCard.tsx`:
```tsx
import { useState, type CSSProperties } from 'react';
import { addToCart } from '../../lib/cart/store';
import { MAX_QTY } from '../../lib/cart/cart';
import { formatPrice, unitPrice } from '../../lib/pricing';
import { firstAvailable, isAvailable, isColorAvailable } from '../../lib/stock';
import type { CardProduct } from './types';
import './ProductCard.css';

export default function ProductCard({ product }: { product: CardProduct }) {
  const colorIds = product.colors.map((c) => c.id);
  const initial = firstAvailable(product, colorIds, product.sizes);
  const soldOut = initial === null;

  const [color, setColor] = useState(initial?.color ?? colorIds[0] ?? '');
  const [size, setSize] = useState(initial?.size ?? product.sizes[0] ?? '');
  const [qty, setQty] = useState(1);

  const canAdd = !soldOut && isAvailable(product, color, size);
  const price = unitPrice(product.price, size, product.priceOverride);

  function pickColor(next: string) {
    setColor(next);
    if (!isAvailable(product, next, size)) {
      const fallback = product.sizes.find((s) => isAvailable(product, next, s));
      if (fallback) setSize(fallback);
    }
  }

  function add() {
    if (!canAdd) return;
    addToCart({ productId: product.id, color, size, qty }, product.name);
    setQty(1);
  }

  const { image } = product;

  return (
    <article className={`pcard${soldOut ? ' is-soldout' : ''}`} data-product-id={product.id}>
      <div className="pcard__media">
        <img
          src={image.src}
          srcSet={image.srcset}
          sizes={image.sizes}
          width={image.width}
          height={image.height}
          alt={`${product.garmentLabel} ${product.name}, ${product.editionName}`}
          loading={product.eager ? 'eager' : 'lazy'}
          fetchPriority={product.eager ? 'high' : 'auto'}
          decoding="async"
          draggable={false}
        />
      </div>

      <div className="pcard__panel">
        <div className="pcard__head">
          <h3 className="pcard__name">{product.name}</h3>
          <span className="pcard__price">{formatPrice(price)}</span>
        </div>

        <div className="pcard__body">
          <fieldset className="pcard__group" disabled={soldOut}>
            <legend>Color</legend>
            <div className="pcard__options">
              {product.colors.map((c) => {
                const ok = isColorAvailable(product, c.id, product.sizes);
                return (
                  <label key={c.id} className={`swatch${ok ? '' : ' is-out'}`} title={c.label}>
                    <input type="radio" name={`${product.id}-color`} value={c.id} checked={color === c.id} disabled={!ok} onChange={() => pickColor(c.id)} />
                    <span className="swatch__dot" style={{ '--swatch': c.hex } as CSSProperties}></span>
                    <span className="sr-only">{c.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="pcard__group" disabled={soldOut}>
            <legend>Talle</legend>
            <div className="pcard__options">
              {product.sizes.map((s) => {
                const ok = isAvailable(product, color, s);
                return (
                  <label key={s} className={`chip${ok ? '' : ' is-out'}`}>
                    <input type="radio" name={`${product.id}-size`} value={s} checked={size === s} disabled={!ok} onChange={() => setSize(s)} />
                    <span>{s}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="pcard__actions">
            <div className="qty" role="group" aria-label="Cantidad">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Restar uno" disabled={soldOut}>−</button>
              <output aria-live="polite">{qty}</output>
              <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label="Sumar uno" disabled={soldOut}>+</button>
            </div>
            <button type="button" className="pcard__add" onClick={add} disabled={!canAdd}>
              {soldOut ? 'Sin stock' : 'Agregar al carrito'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
```

`web/src/components/shop/ProductCard.css`:
```css
.pcard {
  --peek: 62px;
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  isolation: isolate;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.03));
  box-shadow: var(--shadow-card);
}
.pcard__media { aspect-ratio: 4 / 5; background: #0b0612; }
.pcard__media img { width: 100%; height: 100%; object-fit: cover; user-select: none; }

.pcard__panel { flex: 1; display: flex; flex-direction: column; background: var(--panel); border-top: 1px solid var(--border); }
.pcard__head { min-height: var(--peek); display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; }
.pcard__name { font-size: 1.15rem; letter-spacing: 0.12em; line-height: 1.1; }
.pcard__price { font-family: var(--font-display); font-size: 1.3rem; letter-spacing: 0.06em; white-space: nowrap; }
.pcard__body { display: grid; gap: 12px; padding: 0 16px 16px; }

.pcard__group { border: 0; display: grid; gap: 6px; }
.pcard__group legend { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.14em; color: var(--color-muted); margin-bottom: 6px; }
.pcard__options { display: flex; flex-wrap: wrap; gap: 6px; }
.pcard__options input { position: absolute; opacity: 0; pointer-events: none; }

.swatch { position: relative; cursor: pointer; border-radius: 50%; padding: 3px; border: 1px solid transparent; }
.swatch__dot { display: block; width: 22px; height: 22px; border-radius: 50%; background: var(--swatch); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35); }
.swatch:has(input:checked) { border-color: #fff; }
.swatch:has(input:focus-visible), .chip:has(input:focus-visible) { outline: 2px solid #b66fff; outline-offset: 2px; }

.chip { position: relative; cursor: pointer; min-width: 40px; padding: 6px 10px; text-align: center; font-size: 0.85rem; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--glass); transition: background 0.2s ease, border-color 0.2s ease; }
.chip:hover { background: var(--glass-hover); }
.chip:has(input:checked) { background: #fff; color: #0b0612; border-color: #fff; }
.is-out { opacity: 0.35; cursor: not-allowed; text-decoration: line-through; }

.pcard__actions { display: flex; gap: 10px; align-items: center; }
.qty { display: inline-flex; align-items: center; border: 1px solid var(--border); border-radius: var(--radius-pill); background: var(--glass); }
.qty button { width: 34px; height: 38px; border: 0; background: none; font-size: 1.1rem; }
.qty button:disabled { opacity: 0.4; cursor: not-allowed; }
.qty output { min-width: 22px; text-align: center; }

.pcard__add {
  flex: 1; min-height: 42px; padding: 0 14px;
  border-radius: var(--radius-pill); border: 1px solid rgba(255, 255, 255, 0.18);
  background: linear-gradient(90deg, #5b1dd6, #0022ff 55%, #c3007a);
  font-weight: 700; letter-spacing: 0.02em;
  box-shadow: 0 10px 24px rgba(0, 34, 255, 0.28);
  transition: transform 0.25s ease, box-shadow 0.25s ease, filter 0.25s ease;
}
.pcard__add:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.1); }
.pcard__add:disabled { background: rgba(255, 255, 255, 0.12); box-shadow: none; cursor: not-allowed; }

/* Escritorio: la card se abre con hover o con foco. En celular queda siempre abierta. */
@media (hover: hover) and (pointer: fine) {
  .pcard { transition: transform 0.45s var(--ease-out), box-shadow 0.45s var(--ease-out); }
  .pcard:hover, .pcard:focus-within { transform: translateY(-8px); box-shadow: var(--shadow-card-hover); }
  .pcard__panel {
    position: absolute; inset: auto 0 0 0;
    border-radius: var(--radius-md) var(--radius-md) 0 0;
    backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
    transform: translateY(calc(100% - var(--peek)));
    transition: transform 0.45s var(--ease-out);
  }
  .pcard__body { opacity: 0; transition: opacity 0.3s ease; }
  .pcard:hover .pcard__panel, .pcard:focus-within .pcard__panel { transform: none; }
  .pcard:hover .pcard__body, .pcard:focus-within .pcard__body { opacity: 1; transition-delay: 0.1s; }
}
```

- [ ] **Step 4: Carrusel por edición**

`web/src/components/shop/EditionCarousel.astro`:
```astro
---
import ProductCard from './ProductCard';
import { cardImage } from '../../lib/images';
import { resolveOptions } from '../../lib/stock';
import type { Catalog, Edition, Product } from '../../lib/schema';
import type { CardProduct } from './types';

interface Props { edition: Edition; products: Product[]; catalog: Catalog; eagerFirst: boolean }
const { edition, products, catalog, eagerFirst } = Astro.props;

const colorById = new Map(catalog.options.colors.map((c) => [c.id, c]));
const garmentById = new Map(catalog.options.garments.map((g) => [g.id, g]));

const cards: CardProduct[] = await Promise.all(products.map(async (p, i) => {
  const { colors, sizes } = resolveOptions(p, catalog.options);
  return {
    id: p.id,
    name: p.name,
    editionName: edition.name,
    garment: p.garment,
    garmentLabel: garmentById.get(p.garment)!.label,
    image: await cardImage(p.images[0]),
    colors: colors.map((id) => colorById.get(id)!),
    sizes,
    variants: p.variants,
    priceOverride: p.priceOverride,
    price: catalog.pricing[p.garment],
    eager: eagerFirst && i < 3,
  };
}));
const headingId = `edicion-${edition.slug}`;
---
<section class="edition" data-edition={edition.slug} aria-labelledby={headingId}>
  <header class="edition__head" data-reveal>
    <h2 id={headingId} class="edition__title">{edition.name}</h2>
    <p class="edition__tagline">{edition.tagline}</p>
  </header>
  <div class="edition__carousel">
    <button type="button" class="edition__arrow edition__arrow--prev" data-dir="-1" aria-label={`Ver anteriores de ${edition.name}`}>←</button>
    <ul class="edition__track" data-track>
      {cards.map((card) => (
        <li class="edition__item" data-garment={card.garment}>
          <ProductCard client:visible product={card} />
        </li>
      ))}
    </ul>
    <button type="button" class="edition__arrow edition__arrow--next" data-dir="1" aria-label={`Ver siguientes de ${edition.name}`}>→</button>
  </div>
</section>

<style>
  .edition { margin-bottom: 72px; }
  .edition__head { margin-bottom: 20px; }
  .edition__title { font-family: var(--font-display); font-size: clamp(2.2rem, 5vw, 3.6rem); letter-spacing: 0.18em; line-height: 1; }
  .edition__tagline { font-family: var(--font-serif); color: var(--color-muted); margin-top: 6px; }
  .edition__carousel { position: relative; }
  .edition__track {
    list-style: none;
    display: grid; grid-auto-flow: column; grid-auto-columns: min(320px, 78vw); gap: 24px;
    overflow-x: auto; overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory; scroll-behavior: smooth; scrollbar-width: none;
    padding: 14px 4px 28px;
  }
  .edition__track::-webkit-scrollbar { display: none; }
  .edition__track:global(.is-dragging) { scroll-snap-type: none; scroll-behavior: auto; cursor: grabbing; }
  .edition__item { scroll-snap-align: start; }
  .edition__arrow {
    position: absolute; top: 40%; z-index: 2;
    width: 48px; height: 48px; border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.18); background: var(--glass);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    font-size: 1.3rem;
    transition: transform 0.25s ease, background 0.25s ease;
  }
  .edition__arrow:hover { background: var(--glass-hover); transform: translateY(-2px); }
  .edition__arrow--prev { left: -24px; }
  .edition__arrow--next { right: -24px; }
  @media (hover: none), (max-width: 900px) { .edition__arrow { display: none; } }
</style>

<script>
  document.querySelectorAll<HTMLElement>('[data-edition]').forEach((section) => {
    const track = section.querySelector<HTMLElement>('[data-track]');
    if (!track) return;

    const step = () => {
      const item = track.querySelector<HTMLElement>('.edition__item:not([hidden])');
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return item ? item.offsetWidth + gap : 320;
    };
    section.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((btn) => {
      btn.addEventListener('click', () => track.scrollBy({ left: Number(btn.dataset.dir) * step() }));
    });
    section.addEventListener('carousel:reset', () => track.scrollTo({ left: 0, behavior: 'auto' }));

    // Arrastre con mouse. En pantallas táctiles ya funciona el scroll nativo.
    let startX = 0;
    let startLeft = 0;
    let dragging = false;
    let moved = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || (e.target as HTMLElement).closest('button, input, label, a')) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startLeft = track.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) {
        moved = true;
        track.classList.add('is-dragging');
      }
      if (moved) track.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove('is-dragging');
    });
    track.addEventListener('click', (e) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    }, true);
  });
</script>
```

- [ ] **Step 5: Filtros**

`web/src/components/shop/Filters.astro`:
```astro
---
import type { GarmentOption } from '../../lib/schema';
interface Props { garments: GarmentOption[] }
const { garments } = Astro.props;
---
<div class="filters" role="group" aria-label="Filtrar por prenda" data-reveal>
  <button type="button" class="filters__pill" data-filter="all" aria-pressed="true">Todo</button>
  {garments.map((g) => (
    <button type="button" class="filters__pill" data-filter={g.id} aria-pressed="false">{g.plural}</button>
  ))}
</div>

<style>
  .filters { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 56px; }
  .filters__pill {
    padding: 10px 20px; border-radius: var(--radius-pill);
    border: 1px solid var(--border); background: var(--glass);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    font-family: var(--font-display); font-size: 1.1rem; letter-spacing: 0.14em;
    transition: background 0.25s ease, color 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease;
  }
  .filters__pill:hover { background: var(--glass-hover); transform: translateY(-2px); }
  .filters__pill[aria-pressed="true"] { background: #fff; color: #0b0612; box-shadow: 0 10px 30px rgba(182, 111, 255, 0.35); }
</style>

<script>
  const PARAM = 'prenda';
  const pills = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const valid = new Set(pills.map((p) => p.dataset.filter ?? 'all'));

  function apply(requested: string, updateUrl: boolean) {
    const filter = valid.has(requested) ? requested : 'all';
    pills.forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.filter === filter)));

    let anyVisible = false;
    document.querySelectorAll<HTMLElement>('[data-edition]').forEach((section) => {
      let count = 0;
      section.querySelectorAll<HTMLElement>('[data-garment]').forEach((item) => {
        const show = filter === 'all' || item.dataset.garment === filter;
        item.hidden = !show;
        if (show) count++;
      });
      section.hidden = count === 0;
      if (count) anyVisible = true;
      section.dispatchEvent(new CustomEvent('carousel:reset'));
    });
    const empty = document.querySelector<HTMLElement>('[data-shop-empty]');
    if (empty) empty.hidden = anyVisible;

    if (updateUrl) {
      const url = new URL(window.location.href);
      if (filter === 'all') url.searchParams.delete(PARAM);
      else url.searchParams.set(PARAM, filter);
      history.replaceState(null, '', url);
    }
  }

  pills.forEach((p) => p.addEventListener('click', () => apply(p.dataset.filter ?? 'all', true)));
  apply(new URLSearchParams(window.location.search).get(PARAM) ?? 'all', false);
</script>
```

- [ ] **Step 6: Aviso de datos provisorios (solo dev)**

`web/src/components/shop/DraftNotice.astro`:
```astro
---
import { draftSummary } from '../../lib/catalog';
import type { Catalog } from '../../lib/schema';
interface Props { catalog: Catalog }
const { drafts, unpriced } = draftSummary(Astro.props.catalog);
---
{(drafts > 0 || unpriced.length > 0) && (
  <aside class="draft" role="note">
    <strong>Solo lo ves vos (modo local):</strong>
    {drafts > 0 && <span>{drafts} productos con nombre provisorio (draft) en src/content/products.</span>}
    {unpriced.length > 0 && <span>Sin precio cargado: {unpriced.join(', ')} (src/data/pricing.json).</span>}
  </aside>
)}

<style>
  .draft {
    display: grid; gap: 4px; margin-bottom: 32px; padding: 14px 18px;
    border-radius: var(--radius-md); border: 1px dashed #ffc800;
    background: rgba(255, 200, 0, 0.08); color: #ffe38a; font-size: 0.9rem;
  }
</style>
```

- [ ] **Step 7: Página del Shop**

`web/src/pages/index.astro`:
```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Filters from '../components/shop/Filters.astro';
import EditionCarousel from '../components/shop/EditionCarousel.astro';
import DraftNotice from '../components/shop/DraftNotice.astro';
import { getCatalog, garmentsInUse, productsOf, visibleEditions } from '../lib/catalog';

const catalog = getCatalog();
const editions = visibleEditions(catalog);
---
<BaseLayout title="Shop" description="Shop UNICUM: remeras, buzos y más de edición limitada. Elegí tu prenda y consultanos por WhatsApp.">
  <main class="page shop">
    <header class="shop__head" data-reveal>
      <h1 class="shop__title">UNICUM</h1>
      <p class="shop__lead">Diseño. Exclusividad. Identidad.</p>
    </header>
    {import.meta.env.DEV && <DraftNotice catalog={catalog} />}
    <Filters garments={garmentsInUse(catalog)} />
    {editions.map((edition, i) => (
      <EditionCarousel edition={edition} products={productsOf(catalog, edition.slug)} catalog={catalog} eagerFirst={i === 0} />
    ))}
    <p class="shop__empty" data-shop-empty hidden>No hay prendas de este tipo por ahora.</p>
  </main>
</BaseLayout>

<style>
  .shop__head { margin-bottom: 36px; }
  .shop__title { font-size: clamp(3rem, 9vw, 6.5rem); letter-spacing: 0.22em; line-height: 0.95; }
  .shop__lead { font-family: var(--font-serif); font-size: clamp(1.1rem, 2.4vw, 1.6rem); color: var(--color-muted); }
  .shop__empty { color: var(--color-muted); }
</style>
```

- [ ] **Step 8: Tests e2e del Shop (fallan hasta que la página esté completa)**

`web/tests/e2e/helpers.ts`:
```ts
import { expect, type Locator, type Page } from '@playwright/test';

// Saltea el preloader y captura window.open (el link de WhatsApp) en window.__opened.
export async function prepare(page: Page, cart?: string) {
  await page.addInitScript((initialCart) => {
    try { sessionStorage.setItem('unicum:seen', '1'); } catch { /* */ }
    if (initialCart !== undefined && initialCart !== null) localStorage.setItem('unicum:cart', initialCart);
    const w = window as unknown as { __opened: string[] };
    w.__opened = [];
    window.open = ((url: string) => { w.__opened.push(String(url)); return null; }) as typeof window.open;
  }, cart ?? null);
}

export const firstCard = (page: Page) => page.locator('.pcard').first();

// Una isla de Astro está hidratada cuando pierde el atributo "ssr".
export async function waitHydrated(inner: Locator) {
  await inner.scrollIntoViewIfNeeded();
  await expect(inner.locator('xpath=ancestor::astro-island[1]')).not.toHaveAttribute('ssr', /.*/);
}
```

`web/tests/e2e/shop.spec.ts`:
```ts
import { test, expect } from '@playwright/test';
import { firstCard, prepare } from './helpers';

test.beforeEach(async ({ page }) => { await prepare(page); });

test('muestra una sección por edición', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-edition]')).toHaveCount(5);
  await expect(page.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed', 'true');
});

test('filtrar por buzos deja solo buzos y actualiza la URL', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-filter="buzo"]').click();
  await expect(page).toHaveURL(/\?prenda=buzo$/);
  const garments = await page.locator('li[data-garment]:not([hidden])').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.garment));
  expect(garments.length).toBeGreaterThan(0);
  expect(new Set(garments)).toEqual(new Set(['buzo']));
  await page.locator('[data-filter="all"]').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('li[data-garment][hidden]')).toHaveCount(0);
});

test('un filtro inválido en la URL muestra todo', async ({ page }) => {
  await page.goto('/?prenda=xyz');
  await expect(page.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('li[data-garment][hidden]')).toHaveCount(0);
  await expect(page.locator('[data-edition][hidden]')).toHaveCount(0);
});

test('en celular la card está siempre abierta', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'solo celular');
  await page.goto('/');
  const card = firstCard(page);
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('.pcard__panel')).toHaveCSS('transform', 'none');
  await expect(card.locator('.pcard__body')).toHaveCSS('opacity', '1');
  await expect(card.getByRole('button', { name: 'Agregar al carrito' })).toBeVisible();
});

test('en escritorio la card se abre con hover', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'solo escritorio');
  await page.goto('/');
  const card = firstCard(page);
  const panel = card.locator('.pcard__panel');
  await expect(panel).not.toHaveCSS('transform', 'none');
  await card.hover();
  await expect(panel).toHaveCSS('transform', 'none');
});
```

Nota: el test del filtro de buzos asume que hay al menos un buzo (la foto `eterno/4.png` es un buzo). Si en la Task 6 ningún producto quedó como buzo, cambiar `buzo` por una prenda que sí exista y no sea remera.

- [ ] **Step 9: Correr**

Run: `npx vitest run && npm run test:e2e -- tests/e2e/shop.spec.ts`
Expected: PASS en `desktop` y `mobile`; los tests marcados con skip se saltean según el proyecto.

- [ ] **Step 10: Revisión visual**

Con `npm run dev` y Playwright (MCP), capturas del Shop en 1440×900 (antes y durante el hover sobre una card) y en 390×844. Revisar que la estética coincida con el sitio viejo (glass, degradé, tipografías) y que el título de cada edición y el carrusel se lean bien. Corregir lo que esté mal antes del commit.

- [ ] **Step 11: Commit**

```bash
git add -A .
git commit -m "feat: Shop con filtros, carrusel por edición y card de producto

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Carrito en pantalla (botón, aviso "Agregado", panel lateral)

**Files:**
- Create: `web/src/lib/cartLookup.ts`, `web/src/components/cart/Cart.tsx`, `web/src/components/cart/CartDrawer.tsx`, `web/src/components/cart/Cart.css`
- Modify: `web/src/layouts/BaseLayout.astro` (montar `<Cart>`)
- Test: `web/tests/e2e/cart.spec.ts`

**Interfaces:**
- Consumes: `$cart`, `$cartOpen`, `$lastAdded`, `updateQty`, `removeFromCart`, `clearCart`, `pruneCart` (Task 4); `countItems` (Task 4); `CartLookup`, `CartProduct`, `resolveLine`, `orderFromCart` (Task 5); `orderChannel` (Task 5); `formatPrice` (Task 2); `getCatalog`, `visibleEditions` (Task 6); `thumbImage` (Task 8).
- Produces: `buildCartLookup(): Promise<CartLookup>`. En el DOM: `[data-cart-button]`, `[data-cart-count]`, `[data-cart-line]`, `[data-cart-send]`, `#cart-drawer`.

- [ ] **Step 1: Escribir los tests e2e (fallan)**

`web/tests/e2e/cart.spec.ts`:
```ts
import { test, expect, type Page } from '@playwright/test';
import { firstCard, prepare, waitHydrated } from './helpers';

async function addFirst(page: Page) {
  const card = firstCard(page);
  await waitHydrated(card);
  await card.hover();
  await card.getByRole('button', { name: 'Agregar al carrito' }).click();
  return (await card.locator('.pcard__name').innerText()).trim();
}

test('agregar, persistir entre páginas y armar el mensaje de WhatsApp', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  const name = await addFirst(page);
  await expect(page.locator('[data-cart-count]')).toHaveText('1');
  await expect(page.getByRole('status')).toContainText(`Agregado: ${name}`);

  await page.goto('/nosotros');
  await expect(page.locator('[data-cart-count]')).toHaveText('1');
  await page.locator('[data-cart-button]').click();
  await expect(page.locator('#cart-drawer')).toBeVisible();
  await expect(page.locator('[data-cart-line]')).toHaveCount(1);
  await expect(page.locator('[data-cart-line]')).toContainText(name);

  await page.locator('[data-cart-send]').click();
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened).toHaveLength(1);
  expect(opened[0].startsWith('https://wa.me/5491131514981?text=')).toBe(true);
  const text = decodeURIComponent(opened[0].split('?text=')[1]);
  expect(text).toContain('Hola Unicum! Quiero consultar por:');
  expect(text).toContain(`• ${name} (`);
});

test('agregar dos veces el mismo ítem suma cantidad', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await addFirst(page);
  await firstCard(page).getByRole('button', { name: 'Agregar al carrito' }).click();
  await expect(page.locator('[data-cart-count]')).toHaveText('2');
  await page.locator('[data-cart-button]').click();
  await expect(page.locator('[data-cart-line]')).toHaveCount(1);
});

test('cambiar cantidad, quitar y cerrar con Escape', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await addFirst(page);
  await page.locator('[data-cart-button]').click();
  const line = page.locator('[data-cart-line]');
  await line.getByRole('button', { name: 'Sumar uno' }).click();
  await expect(page.locator('[data-cart-count]')).toHaveText('2');
  await line.getByRole('button', { name: /^Quitar/ }).click();
  await expect(line).toHaveCount(0);
  await expect(page.locator('[data-cart-send]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.locator('#cart-drawer')).not.toBeInViewport();
});

test('productos que ya no existen se descartan', async ({ page }) => {
  await prepare(page, JSON.stringify([{ productId: 'no-existe', color: 'negro', size: 'M', qty: 3 }]));
  await page.goto('/');
  await expect(page.locator('[data-cart-button]')).toBeVisible();
  await expect(page.locator('[data-cart-count]')).toHaveCount(0);
});

test('un carrito guardado dañado no rompe la página', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await prepare(page, '{roto');
  await page.goto('/');
  await expect(page.locator('[data-cart-button]')).toBeVisible();
  await expect(page.locator('[data-cart-count]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
```

- [ ] **Step 2: Correr y ver que falla**

Run: `npm run test:e2e -- tests/e2e/cart.spec.ts`
Expected: FAIL (no existe `[data-cart-button]`).

- [ ] **Step 3: Datos del carrito para el navegador**

`web/src/lib/cartLookup.ts`:
```ts
import { getCatalog, productsOf, visibleEditions } from './catalog';
import { thumbImage } from './images';
import type { CartLookup, CartProduct } from './order/fromCart';

// Lo mínimo que el carrito necesita saber de cada producto visible.
export async function buildCartLookup(): Promise<CartLookup> {
  const catalog = getCatalog();
  const garmentLabel = new Map(catalog.options.garments.map((g) => [g.id, g.label]));
  const products: Record<string, CartProduct> = {};
  for (const edition of visibleEditions(catalog)) {
    for (const p of productsOf(catalog, edition.slug)) {
      products[p.id] = {
        name: p.name,
        editionName: edition.name,
        garment: p.garment,
        garmentLabel: garmentLabel.get(p.garment) ?? p.garment,
        thumb: await thumbImage(p.images[0]),
        ...(p.priceOverride !== undefined ? { priceOverride: p.priceOverride } : {}),
      };
    }
  }
  return {
    products,
    pricing: catalog.pricing,
    colorLabels: Object.fromEntries(catalog.options.colors.map((c) => [c.id, c.label])),
  };
}
```

- [ ] **Step 4: Isla del carrito**

`web/src/components/cart/Cart.tsx`:
```tsx
import { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { $cart, $cartOpen, $lastAdded, pruneCart } from '../../lib/cart/store';
import { countItems } from '../../lib/cart/cart';
import type { CartLookup } from '../../lib/order/fromCart';
import CartDrawer from './CartDrawer';
import './Cart.css';

export default function Cart({ lookup }: { lookup: CartLookup }) {
  const lines = useStore($cart);
  const open = useStore($cartOpen);
  const lastAdded = useStore($lastAdded);
  const [bump, setBump] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { pruneCart(new Set(Object.keys(lookup.products))); }, [lookup]);

  useEffect(() => {
    if (!lastAdded) return;
    setBump(true);
    setToast(lastAdded.name);
    const t1 = setTimeout(() => setBump(false), 600);
    const t2 = setTimeout(() => setToast(null), 2400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [lastAdded]);

  const count = countItems(lines);

  return (
    <>
      <button
        type="button"
        className={`cart-btn${bump ? ' is-bump' : ''}`}
        aria-label={`Abrir carrito (${count} ${count === 1 ? 'producto' : 'productos'})`}
        aria-expanded={open}
        aria-controls="cart-drawer"
        onClick={() => $cartOpen.set(true)}
        data-cart-button
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 7h12l-1 13H7L6 7Z"></path>
          <path d="M9 7a3 3 0 0 1 6 0"></path>
        </svg>
        {count > 0 && <span className="cart-btn__count" data-cart-count>{count}</span>}
      </button>
      <div className={`cart-toast${toast ? ' is-visible' : ''}`} role="status" aria-live="polite">
        {toast ? `Agregado: ${toast}` : ''}
      </div>
      <CartDrawer lines={lines} lookup={lookup} open={open} onClose={() => $cartOpen.set(false)} />
    </>
  );
}
```

`web/src/components/cart/CartDrawer.tsx`:
```tsx
import { useEffect, useRef } from 'react';
import { clearCart, removeFromCart, updateQty } from '../../lib/cart/store';
import type { CartLine } from '../../lib/cart/cart';
import { orderFromCart, resolveLine, type CartLookup, type ResolvedLine } from '../../lib/order/fromCart';
import { orderChannel } from '../../lib/order';
import { formatPrice } from '../../lib/pricing';

type Props = { lines: CartLine[]; lookup: CartLookup; open: boolean; onClose: () => void };

export default function CartDrawer({ lines, lookup, open, onClose }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const items = lines.map((l) => resolveLine(l, lookup)).filter((l): l is ResolvedLine => l !== null);
  const missingPrice = items.some((i) => i.unitPrice <= 0);
  const total = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('cart-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('cart-open');
      previous?.focus();
    };
  }, [open, onClose]);

  function send() {
    if (!items.length) return;
    void orderChannel.send(orderFromCart(lines, lookup));
  }

  return (
    <div className={`cart-layer${open ? ' is-open' : ''}`} inert={!open}>
      <div className="cart-backdrop" onClick={onClose}></div>
      <aside id="cart-drawer" className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabIndex={-1} ref={panelRef}>
        <header className="cart-drawer__head">
          <h2 id="cart-title">Tu carrito</h2>
          <button type="button" className="cart-drawer__close" onClick={onClose} aria-label="Cerrar carrito">×</button>
        </header>

        {items.length === 0 ? (
          <p className="cart-empty">Todavía no agregaste nada. Elegí tu prenda en el Shop.</p>
        ) : (
          <ul className="cart-lines">
            {items.map((item) => (
              <li key={item.key} className="cart-line" data-cart-line>
                <img src={item.thumb} alt="" width={60} height={75} loading="lazy" />
                <div className="cart-line__info">
                  <p className="cart-line__name">{item.name}</p>
                  <p className="cart-line__meta">{`${item.edition} · ${item.garment} · ${item.color} · Talle ${item.size}`}</p>
                  <div className="cart-line__row">
                    <div className="qty" role="group" aria-label={`Cantidad de ${item.name}`}>
                      <button type="button" onClick={() => updateQty(item.key, item.qty - 1)} aria-label="Restar uno">−</button>
                      <output>{item.qty}</output>
                      <button type="button" onClick={() => updateQty(item.key, item.qty + 1)} aria-label="Sumar uno">+</button>
                    </div>
                    <span className="cart-line__price">{formatPrice(item.unitPrice * item.qty)}</span>
                  </div>
                </div>
                <button type="button" className="cart-line__remove" onClick={() => removeFromCart(item.key)} aria-label={`Quitar ${item.name}`}>×</button>
              </li>
            ))}
          </ul>
        )}

        <footer className="cart-foot">
          <div className="cart-total">
            <span>Total estimado</span>
            <strong>{missingPrice ? '$ —' : formatPrice(total)}</strong>
          </div>
          <button type="button" className="cart-send" onClick={send} disabled={!items.length} data-cart-send>Consultar por WhatsApp</button>
          {items.length > 0 && <button type="button" className="cart-clear" onClick={clearCart}>Vaciar carrito</button>}
          <p className="cart-note">Acá no se cobra nada: te respondemos por WhatsApp con disponibilidad y formas de pago.</p>
        </footer>
      </aside>
    </div>
  );
}
```

`web/src/components/cart/Cart.css`:
```css
.cart-btn {
  position: fixed; top: 20px; right: 24px; z-index: var(--z-cart);
  width: 56px; height: 56px; border-radius: 50%;
  display: grid; place-items: center;
  border: 1px solid var(--border); background: var(--glass);
  backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.3);
  transition: transform 0.25s ease, background 0.25s ease;
}
.cart-btn:hover { background: var(--glass-hover); transform: translateY(-2px); }
.cart-btn.is-bump { animation: cart-bump 0.6s var(--ease-out); }
.cart-btn__count {
  position: absolute; top: -4px; right: -4px; min-width: 22px; height: 22px; padding: 0 6px;
  display: grid; place-items: center; border-radius: var(--radius-pill);
  background: var(--magenta); font-size: 0.75rem; font-weight: 700;
}
@keyframes cart-bump { 30% { transform: scale(1.18); } 60% { transform: scale(0.95); } }

.cart-toast {
  position: fixed; top: 86px; right: 24px; z-index: var(--z-cart);
  padding: 10px 16px; border-radius: var(--radius-pill);
  background: var(--panel); border: 1px solid var(--border); font-size: 0.9rem;
  opacity: 0; transform: translateY(-8px); pointer-events: none;
  transition: opacity 0.3s ease, transform 0.3s var(--ease-out);
}
.cart-toast.is-visible { opacity: 1; transform: none; }

.cart-layer { position: fixed; inset: 0; z-index: calc(var(--z-cart) + 1); pointer-events: none; }
.cart-layer.is-open { pointer-events: auto; }
.cart-backdrop { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.55); opacity: 0; transition: opacity 0.35s ease; }
.cart-layer.is-open .cart-backdrop { opacity: 1; }
.cart-drawer {
  position: absolute; top: 0; right: 0; bottom: 0; width: min(420px, 100%);
  display: flex; flex-direction: column;
  background: var(--panel); border-left: 1px solid var(--border);
  backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
  transform: translateX(100%); transition: transform 0.45s var(--ease-out);
  outline: none;
}
.cart-layer.is-open .cart-drawer { transform: none; }
html.cart-open { overflow: hidden; }

.cart-drawer__head { display: flex; justify-content: space-between; align-items: center; padding: 24px; border-bottom: 1px solid var(--border); }
.cart-drawer__head h2 { font-family: var(--font-display); letter-spacing: 0.16em; font-size: 1.8rem; }
.cart-drawer__close { width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--border); background: var(--glass); font-size: 1.4rem; }
.cart-empty { padding: 24px; color: var(--color-muted); }

.cart-lines { list-style: none; flex: 1; overflow-y: auto; padding: 8px 24px; }
.cart-line { display: grid; grid-template-columns: 60px 1fr auto; gap: 12px; padding: 14px 0; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
.cart-line img { border-radius: 8px; object-fit: cover; }
.cart-line__name { font-weight: 700; }
.cart-line__meta { font-size: 0.8rem; color: var(--color-muted); }
.cart-line__row { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; }
.cart-line__price { font-family: var(--font-display); font-size: 1.2rem; letter-spacing: 0.05em; }
.cart-line__remove { align-self: start; width: 30px; height: 30px; border-radius: 50%; border: 0; background: none; font-size: 1.2rem; color: var(--color-muted); }
.cart-line .qty { display: inline-flex; align-items: center; border: 1px solid var(--border); border-radius: var(--radius-pill); }
.cart-line .qty button { width: 30px; height: 32px; border: 0; background: none; }
.cart-line .qty output { min-width: 20px; text-align: center; }

.cart-foot { display: grid; gap: 10px; padding: 20px 24px 28px; border-top: 1px solid var(--border); }
.cart-total { display: flex; justify-content: space-between; align-items: baseline; }
.cart-total strong { font-family: var(--font-display); font-size: 1.6rem; letter-spacing: 0.05em; }
.cart-send {
  min-height: 50px; border-radius: var(--radius-pill); border: 0;
  background: #25d366; color: #04210f; font-weight: 700; font-size: 1rem;
  transition: transform 0.25s ease, filter 0.25s ease;
}
.cart-send:hover:not(:disabled) { transform: translateY(-2px); filter: brightness(1.05); }
.cart-send:disabled { background: rgba(255, 255, 255, 0.12); color: var(--color-muted); cursor: not-allowed; }
.cart-clear { border: 0; background: none; color: var(--color-muted); text-decoration: underline; font-size: 0.85rem; }
.cart-note { font-size: 0.78rem; color: var(--color-muted); text-align: center; }

@media (max-width: 900px) {
  .cart-btn { top: 8px; right: 12px; width: 48px; height: 48px; }
  .cart-toast { top: 68px; right: 12px; }
}
```

- [ ] **Step 5: Montar el carrito en el layout**

En `web/src/layouts/BaseLayout.astro`, en el frontmatter, agregar:
```ts
import Cart from '../components/cart/Cart';
import { buildCartLookup } from '../lib/cartLookup';
const cartLookup = await buildCartLookup();
```
Y en el `<body>`, justo después de `<Nav />`:
```astro
<Cart client:only="react" lookup={cartLookup} />
```

- [ ] **Step 6: Correr todos los tests**

Run: `npx vitest run && npm run test:e2e`
Expected: PASS (unitarios y e2e, en desktop y mobile).

- [ ] **Step 7: Commit**

```bash
git add -A .
git commit -m "feat: carrito con contador, aviso y panel que consulta por WhatsApp

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Verificación de rendimiento y revisión visual

**Files:**
- Modify: lo que haga falta para cumplir las metas (sin agregar funcionalidades).

- [ ] **Step 1: Peso del build**

```bash
npm run build
du -sh dist
du -sh dist/_astro
find dist/_astro -name "*.js" -exec du -k {} + | sort -n | tail -5
```
Expected: `dist` en decenas de MB como mucho (no ~100 MB). JS total del Shop dentro del presupuesto (≤ ~120 KB comprimido).

- [ ] **Step 2: Lighthouse en celular**

Con `npm run preview` corriendo en otra terminal:
```bash
export CHROME_PATH="$(node -e "console.log(require('@playwright/test').chromium.executablePath())")"
npx lighthouse http://localhost:4321/ --only-categories=performance,accessibility --form-factor=mobile --screenEmulation.mobile --quiet --chrome-flags="--headless=new" --output=json --output-path=./lighthouse-shop.json
node -e "const r=require('./lighthouse-shop.json');for(const [k,v] of Object.entries(r.categories))console.log(k, Math.round(v.score*100));console.log('LCP', r.audits['largest-contentful-paint'].displayValue)"
rm lighthouse-shop.json
```
Expected: performance ≥ 90, accessibility ≥ 90, LCP < 2,5 s. Si no se cumple, arreglar lo que marque Lighthouse (por ejemplo, prioridad de la primera imagen, tamaños de `sizes` o contraste) y volver a medir.

- [ ] **Step 3: Capturas finales**

Con Playwright (MCP) sobre `npm run preview`: Shop en 1440×900 y 390×844, carrito abierto en ambos y filtro "Buzos" activo. Revisarlas contra la estética del sitio viejo y anotar para el dueño cualquier decisión visual que haya que validar.

- [ ] **Step 4: Todos los tests**

Run: `npx vitest run && npm run test:e2e`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A .
git commit -m "perf: ajustes de rendimiento y accesibilidad del Shop

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```
