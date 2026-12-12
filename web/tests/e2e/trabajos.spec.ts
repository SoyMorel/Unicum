import { test, expect, type Page } from '@playwright/test';
import { prepare } from './helpers';
import { readFileSync, readdirSync } from 'node:fs';

// Página Trabajos (/), según docs/trabajos/DIRECCION.md: Apertura, Qué hacemos, Galería y Cierre.
// Los datos se leen de los mismos archivos que usa la página (Playwright no importa JSON como Astro).
type Media = { type: 'image' | 'video'; alt: string };
const json = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const carpeta = <T extends { orden: number }>(dir: string): T[] =>
  readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith('.json'))
    .map((f) => json<T>(`${dir}${f}`)).sort((a, b) => a.orden - b.orden);
const rubros = carpeta<{ nombre: string; mensaje?: string; orden: number }>('../../src/content/trabajos/rubros/');
const destacados = carpeta<{ media: Media[]; orden: number }>('../../src/content/trabajos/destacados/');
const galeria = json<Media[]>('../../src/content/trabajos/galeria.json');
const hola = json<{ whatsappGreeting: string }>('../../src/data/site.json').whatsappGreeting;
const consultaRubro = (nombre: string, mensaje?: string) => mensaje ?? `${hola} Quiero consultar por ${nombre.toLocaleLowerCase('es-AR')}`;
const consultaCierre = (tipo: 'persona' | 'empresa') => tipo === 'persona'
  ? `${hola} Quiero armar mi prenda`
  : `${hola} Somos una empresa y queremos consultar por prendas u objetos con nuestra marca`;
const textoDe = (href: string | null) => decodeURIComponent(new URL(href!).searchParams.get('text')!);

async function waLinks(page: Page, scope: string) {
  return page.locator(`${scope} a[href^="https://wa.me/"]`).evaluateAll((as) =>
    as.map((a) => ({ href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel') })));
}

test.describe('Trabajos', () => {
  test.beforeEach(async ({ page }) => { await prepare(page); });

  test('sin pantalla de carga, con el título real', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#preloader')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Todo lo que\s*estampamos/i);
  });

  test('un "Consultá" por rubro, en orden y con su mensaje de WhatsApp', async ({ page }) => {
    await page.goto('/');
    const links = await waLinks(page, '[data-rubros]');
    expect(links).toHaveLength(rubros.length);
    links.forEach((l, i) => {
      expect(textoDe(l.href)).toBe(consultaRubro(rubros[i].nombre, rubros[i].mensaje));
      expect(l.target).toBe('_blank');
      expect(l.rel).toBe('noopener noreferrer');
    });
  });

  test('el cierre lleva a WhatsApp como persona y como empresa', async ({ page }) => {
    await page.goto('/');
    const links = await waLinks(page, '[data-cierre]');
    expect(links.map((l) => textoDe(l.href))).toEqual([consultaCierre('persona'), consultaCierre('empresa')]);
    for (const l of links) expect(l.rel).toBe('noopener noreferrer');
  });

  test('la galería tiene todas las fotos con su texto alternativo', async ({ page }) => {
    await page.goto('/');
    const alts = await page.locator('[data-galeria] img').evaluateAll((imgs) => imgs.map((i) => i.getAttribute('alt')));
    const esperadas = [...destacados.flatMap((d) => d.media), ...galeria].filter((m) => m.type === 'image').map((m) => m.alt);
    expect(alts.sort()).toEqual(esperadas.sort());
  });

  test('sin scroll hacia el costado', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test('al volver a mitad de página, los rubros se arman igual', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-rubros]')!.offsetTop));
    await page.reload();
    await expect(page.locator('[data-rubros]')).toHaveClass(/is-dots/, { timeout: 5000 });
  });

  test.describe('con "reducir movimiento"', () => {
    test.use({ reducedMotion: 'reduce' });
    test('nada se fija y los rubros quedan como lista con fotos', async ({ page }) => {
      await page.goto('/');
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(600);
      await expect(page.locator('.pin-spacer')).toHaveCount(0);
      await expect(page.locator('[data-rubros]')).not.toHaveClass(/is-dots/);
      await expect(page.locator('[data-rubro] img').first()).toBeVisible();
    });
  });

  test.describe('sin JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('se leen el título, los rubros y los botones del cierre', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      for (const r of rubros) await expect(page.getByRole('heading', { name: r.nombre, exact: true })).toBeVisible();
      await expect(page.locator('[data-cierre] a[href^="https://wa.me/"]')).toHaveCount(2);
    });
  });
});
