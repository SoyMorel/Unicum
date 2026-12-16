import { test, expect, type Page } from '@playwright/test';
import { prepare } from './helpers';
import { readFileSync, readdirSync } from 'node:fs';

// Página Trabajos (/), según docs/trabajos/DIRECCION.md: Apertura, Qué hacemos, Galería y Cierre.
// Los datos se leen de los mismos archivos que usa la página (Playwright no importa JSON como Astro).
type Media = { type: 'image' | 'video'; alt: string; src: string; poster?: string };
const json = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const carpeta = <T extends { orden: number }>(dir: string): T[] =>
  readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith('.json'))
    .map((f) => json<T>(`${dir}${f}`)).sort((a, b) => a.orden - b.orden);
const rubros = carpeta<{ nombre: string; mensaje?: string; orden: number; media?: Media }>('../../src/content/trabajos/rubros/');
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

  // Bitácora 43: Trabajos también tiene la pantalla de carga (solo en compu y una vez por visita; acá ya se vio).
  test('la pantalla de carga no tapa el título real', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#preloader')).toBeHidden();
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

  test('la apertura y la galería muestran todas las fotos de galeria.json con su texto alternativo', async ({ page }) => {
    await page.goto('/');
    const alts = (sel: string) => page.locator(`${sel} img`).evaluateAll((imgs) => imgs.map((i) => i.getAttribute('alt')));
    const fotos = galeria.filter((m) => m.type === 'image').map((m) => m.alt);
    expect(await alts('[data-apertura]')).toEqual(fotos.slice(0, 8));
    expect((await alts('[data-galeria]')).sort()).toEqual(fotos.slice(8).sort());
  });

  test('ninguna foto se repite: cada una está en un solo lugar (apertura, rubros, galería o destacados)', () => {
    const fotos = [
      ...galeria, ...rubros.flatMap((r) => (r.media ? [r.media] : [])), ...destacados.flatMap((d) => d.media),
    ].map((m) => (m.type === 'image' ? m.src : m.poster ?? m.src));
    expect(fotos.filter((f, i) => fotos.indexOf(f) !== i)).toEqual([]);
  });

  test('sin scroll hacia el costado', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  // Revisión final (bitácora 21): con partículas, los rubros 2 en adelante estaban ocultos del todo (visibility) y el
  // teclado y los lectores de pantalla solo encontraban "Remeras". Ahora todos existen; al llegar con Tab a uno, se muestra.
  test('con partículas, todos los rubros y sus botones existen para el teclado y los lectores de pantalla', async ({ page, isMobile }) => {
    test.skip(isMobile, 'el teclado es de compu');
    await page.goto('/');
    await page.mouse.move(20, 20);
    const sec = page.locator('[data-rubros]');
    await expect(sec).toHaveClass(/is-dots/);
    // Los rubros se arman después del primer dibujo (bitácora 51): se espera a que queden fijos.
    await expect(sec.locator('xpath=..')).toHaveClass(/pin-spacer/);
    await expect(sec.getByRole('link', { name: /^Consultá por/ })).toHaveCount(rubros.length);
    const tercero = sec.locator('[data-rubro]').nth(2);
    await tercero.getByRole('link').focus();
    await expect(tercero.getByRole('link')).toBeFocused();
    await expect(tercero).toHaveClass(/is-on/);
  });

  // Pedido del dueño (bitácora 38): en la compu cada nombre de rubro también es un botón, como en el celular.
  test('en compu, cada nombre de rubro es un botón que lleva a ese rubro', async ({ page, isMobile }) => {
    test.skip(isMobile, 'en celular ya se prueba tocando');
    await page.goto('/');
    await page.mouse.move(20, 20);
    const sec = page.locator('[data-rubros]');
    await expect(sec).toHaveClass(/is-dots/);
    await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-rubros]')!.getBoundingClientRect().top + scrollY + 2));
    await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
    // Se espera a que la página termine de acomodarse al entrar en la sección (si no, el clic cae a mitad del viaje).
    await page.waitForFunction(() => new Promise((r) => { const y = scrollY; setTimeout(() => r(scrollY === y), 400); }));
    const botones = sec.getByRole('button', { name: /^Ver / });
    await expect(botones).toHaveCount(rubros.length);
    await expect(botones.nth(4)).toHaveCSS('cursor', 'pointer');
    await botones.nth(4).click();
    await expect(sec.locator('[data-rubro]').nth(4)).toHaveClass(/is-on/);
    await expect(sec.locator('[data-rubro-step]').nth(4)).toHaveClass(/is-on/);
    await expect(botones.nth(4)).toHaveAttribute('aria-current', 'true');
    // Y con el teclado: Enter sobre un botón también lleva.
    await botones.nth(1).focus();
    await page.keyboard.press('Enter');
    await expect(sec.locator('[data-rubro]').nth(1)).toHaveClass(/is-on/);
  });

  // Pedido del dueño (bitácora 55): sin aviso, la foto de puntos parecía pixelada y nadie sabía que el mouse la acerca.
  test('en compu, arriba de la foto un aviso invita a acercar el mouse (y se apaga en los rubros sin foto)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'el mouse es de compu');
    await page.goto('/#que-hacemos');
    await page.mouse.move(20, 20);
    const sec = page.locator('[data-rubros]');
    await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
    const aviso = sec.locator('.rb__lupa');
    await expect(aviso).toHaveText('Acercá el mouse a la foto y mirá el detalle');
    await expect.poll(async () => Number(await aviso.evaluate((el) => getComputedStyle(el).opacity)), { timeout: 6000 }).toBeGreaterThan(0.95);
    // Sin pastilla (bitácora 56): ni fondo ni borde; la rasqueta lo imprime, como el aviso del celular.
    await expect(aviso).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(aviso).toHaveCSS('border-top-width', '0px');
    await expect(aviso.locator('.rb__lupa-ink')).not.toHaveCSS('animation-name', 'none');
    // Está arriba de la foto, sin taparla.
    const a = (await aviso.boundingBox())!, f = (await sec.locator('[data-dots-frame]').boundingBox())!;
    expect(a.y + a.height).toBeLessThanOrEqual(f.y);
    // Al acercar el mouse a la foto, el texto queda impreso y quieto.
    await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2);
    await expect(aviso.locator('.rb__lupa-ink')).toHaveCSS('animation-name', 'none');
    // Pantalones todavía no tiene foto: ahí no hay nada que acercar.
    await page.waitForFunction(() => new Promise((r) => { const y = scrollY; setTimeout(() => r(scrollY === y), 400); }));
    await sec.getByRole('button', { name: 'Ver pantalones' }).click();
    await expect.poll(async () => Number(await aviso.evaluate((el) => getComputedStyle(el).opacity)), { timeout: 4000 }).toBeLessThan(0.05);
  });

  test('si el navegador pierde el 3D de los rubros, vuelve la lista común', async ({ page }) => {
    await page.goto('/');
    await page.mouse.move(20, 20);
    const host = page.locator('[data-dots-canvas]');
    await expect(host).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>('[data-dots-canvas] canvas')!;
      const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext;
      gl.getExtension('WEBGL_lose_context')!.loseContext();
    });
    await expect(page.locator('[data-rubros]')).not.toHaveClass(/is-dots/);
    await expect(page.locator('[data-rubros]').getByRole('link', { name: /^Consultá por/ })).toHaveCount(rubros.length);
  });

  // Detalle anotado en la revisión (bitácora 22): con la tecla Fin desde arriba, la sección de rubros "atrapaba" la página
  // al pasar y la devolvía al primer rubro.
  test('la tecla Fin lleva al final de la página aunque pase por los rubros', async ({ page, isMobile }) => {
    test.skip(isMobile, 'el teclado es de compu');
    await page.goto('/');
    await page.mouse.move(20, 20);
    await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
    await page.keyboard.press('End');
    await page.waitForTimeout(1800);
    expect(await page.evaluate(() => scrollY >= document.documentElement.scrollHeight - innerHeight - 80)).toBe(true);
  });

  test('la tecla Inicio vuelve arriba de todo aunque pase por los rubros', async ({ page, isMobile }) => {
    test.skip(isMobile, 'el teclado es de compu');
    await page.goto('/');
    await page.mouse.move(20, 20);
    await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
    await page.keyboard.press('End');
    await page.waitForTimeout(1800);
    await page.keyboard.press('Home');
    await page.waitForTimeout(1800);
    expect(await page.evaluate(() => scrollY)).toBeLessThan(80);
  });

  test('con partículas, los rubros sin foto también se arman (con su nombre)', async ({ page }) => {
    await page.goto('/');
    await page.mouse.move(20, 20);
    await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
    await expect(page.locator('[data-rubros]')).toHaveClass(/is-dots/);
  });

  // Prueba en celular del dueño (bitácora 23): la sección fija peleaba con el impulso del dedo; con un deslizamiento se
  // salteaba rubros y bajando rápido la página temblaba y la galería se metía encima. En pantallas táctiles los rubros
  // se pasan de costado (uno por deslizamiento, lo hace el navegador) y la página baja normal.
  test.describe('en pantallas táctiles', () => {
    test.beforeEach(({ isMobile }) => { test.skip(!isMobile, 'solo celular'); });

    test('los rubros no fijan la página: se pasan deslizando de costado', async ({ page }) => {
      await page.goto('/');
      const sec = page.locator('[data-rubros]');
      await expect(sec).toHaveClass(/is-swipe/);
      await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-rubros]')!.offsetTop));
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      expect(await sec.evaluate((el) => el.parentElement!.classList.contains('pin-spacer'))).toBe(false);
      const list = sec.locator('.rb__list');
      expect(await list.evaluate((el) => getComputedStyle(el).scrollSnapType)).toContain('x mandatory');
      await list.evaluate((el) => el.scrollTo({ left: el.clientWidth * 2 }));
      await expect(sec.locator('[data-rubro]').nth(2)).toHaveClass(/is-on/);
      await expect(sec.locator('[data-rubro-step]').nth(2)).toHaveClass(/is-on/);
    });

    test('tocar un nombre de la lista lleva a ese rubro', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-rubros]')!.offsetTop));
      const sec = page.locator('[data-rubros]');
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      await sec.locator('[data-rubro-step]').nth(4).tap();
      await expect(sec.locator('[data-rubro]').nth(4)).toHaveClass(/is-on/);
    });

    test('bajando rápido, la página no vuelve para atrás ni tiembla', async ({ page }) => {
      await page.goto('/');
      await page.touchscreen.tap(200, 200);
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      const fondo = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      const ys: number[] = [];
      for (let y = 0; y <= fondo; y += 700) { await page.evaluate((v) => scrollTo(0, v), y); ys.push(await page.evaluate(() => scrollY)); }
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(1500);
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(fondo - 80);
      // Nunca retrocede mientras baja.
      ys.forEach((y, i) => { if (i) expect(y).toBeGreaterThanOrEqual(ys[i - 1]); });
    });

    test('llegando con el link a la sección, la foto de puntos se arma sin tocar nada', async ({ page }) => {
      await page.goto('/#que-hacemos');
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
    });

    test('los nombres de los rubros entran en un renglón y siguen al rubro que se ve', async ({ page }) => {
      await page.goto('/#que-hacemos');
      const sec = page.locator('[data-rubros]');
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      const tops = await sec.locator('[data-rubro-step]').evaluateAll((ls) => new Set(ls.map((l) => Math.round(l.getBoundingClientRect().top))).size);
      expect(tops).toBe(1);
      await sec.locator('.rb__list').evaluate((el) => el.scrollTo({ left: el.clientWidth * 20 }));
      const ultimo = sec.locator('[data-rubro-step]').nth(rubros.length - 1);
      await expect(ultimo).toHaveClass(/is-on/);
      await expect(ultimo).toBeInViewport();
    });

    // Prueba del dueño (bitácora 24): entre rubro y rubro había un espacio que la cuenta no sumaba; cuanto más lejos,
    // más se corría (en Gorras se veían los almohadones y Empresas salía dos veces).
    test('cada rubro muestra su propia foto, también los últimos', async ({ page }) => {
      await page.goto('/#que-hacemos');
      const sec = page.locator('[data-rubros]');
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      const list = sec.locator('.rb__list');
      for (const i of [7, rubros.length - 2, rubros.length - 1]) {
        await list.evaluate((el, n) => {
          const item = el.querySelectorAll<HTMLElement>('[data-rubro]')[n];
          el.scrollLeft += item.getBoundingClientRect().left - el.getBoundingClientRect().left;
        }, i);
        await expect(sec.locator('[data-rubro-step]').nth(i)).toHaveClass(/is-on/);
        await expect(sec.locator('[data-rubro]').nth(i)).toHaveClass(/is-on/);
      }
    });

    test('deslizar sobre la foto también pasa de rubro', async ({ page }) => {
      await page.goto('/#que-hacemos');
      const sec = page.locator('[data-rubros]');
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      const frame = page.locator('[data-dots-frame]');
      const swipe = async (from: number, to: number) => {
        await frame.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 7, isPrimary: true, clientX: from, clientY: 200, bubbles: true });
        await frame.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 7, isPrimary: true, clientX: to, clientY: 205, bubbles: true });
      };
      await swipe(300, 80); // hacia la izquierda: el siguiente
      await expect(sec.locator('[data-rubro]').nth(1)).toHaveClass(/is-on/);
      await swipe(300, 80);
      await expect(sec.locator('[data-rubro]').nth(2)).toHaveClass(/is-on/);
      await swipe(80, 300); // hacia la derecha: el anterior
      await expect(sec.locator('[data-rubro]').nth(1)).toHaveClass(/is-on/);
      expect(await frame.evaluate((el) => getComputedStyle(el).touchAction)).toBe('pan-y');
    });

    // Bitácora 27: nada de pastilla genérica ni flechas. El aviso es una pasada de rasqueta (como al estampar) que
    // "imprime" el nombre del rubro que sigue; cambia con cada rubro y en el último no queda nada por deslizar.
    test('el aviso imprime el rubro que sigue, sin pastilla ni flecha', async ({ page }) => {
      await page.goto('/#que-hacemos');
      const sec = page.locator('[data-rubros]');
      const hint = sec.locator('.rb__hint');
      await expect(hint).toBeVisible();
      await expect(hint).toHaveText(`Deslizá: sigue ${rubros[1].nombre}`);
      const css = await hint.evaluate((el) => { const s = getComputedStyle(el); return { radius: s.borderRadius, bg: s.backgroundColor, border: s.borderTopWidth }; });
      expect(css).toEqual({ radius: '0px', bg: 'rgba(0, 0, 0, 0)', border: '0px' });
      await expect(sec.locator('.rb__squeegee')).toHaveCount(1);
      // Bitácora 28: la rasqueta va de izquierda a derecha (empieza en el borde izquierdo) y más lenta.
      const rasqueta = await sec.locator('.rb__squeegee').evaluate((el) => ({
        left: getComputedStyle(el, '::after').left, dur: getComputedStyle(el).animationDuration,
      }));
      expect(rasqueta).toEqual({ left: '-8px', dur: '4.8s' });
      // Los botones funcionan cuando Trabajos terminó de armarse (bitácora 51).
      await page.waitForFunction(() => performance.getEntriesByName('unicum:trabajos-listo').length > 0);
      await sec.locator('[data-rubro-step]').nth(1).click();
      await expect(hint).toHaveText(`Deslizá: sigue ${rubros[2].nombre}`);
      await sec.locator('[data-rubro-step]').nth(rubros.length - 1).click();
      await expect(hint).toBeHidden();
    });

    // Pedido del dueño (bitácora 25): sin lupa, la foto tiene que verse 100% nítida. Las partículas arman la foto en
    // cada cambio y, formada, aparece la foto real con un aura de puntos alrededor.
    // Bitácora 26: la foto tiene la misma forma (el óvalo de la nube) y nace de a poco mientras llegan los puntos.
    const opacidad = (loc: import('@playwright/test').Locator) => loc.evaluate((el) => Number(getComputedStyle(el).opacity));
    test('formada, se ve la foto real nítida, con la misma forma de óvalo que la nube de puntos', async ({ page }) => {
      await page.goto('/#que-hacemos');
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      const foto = page.locator('[data-dots-real="0"]');
      await expect.poll(() => opacidad(foto), { timeout: 6000 }).toBeGreaterThan(0.95);
      expect(await foto.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
      const css = await foto.evaluate((el) => { const s = getComputedStyle(el); return { mask: s.maskImage || s.webkitMaskImage, radius: s.borderRadius }; });
      // Solo la forma de la nube (sin la lupa ni el recuadro): la foto ocupa el mismo óvalo que formaron los puntos.
      expect(css.mask).toMatch(/^url\("?data:image\/png/);
      expect(css.mask).not.toContain('gradient');
      expect(parseFloat(css.radius)).toBe(0);
      await expect(page.locator('[data-dots-frame]')).toHaveAttribute('data-nitida', '1');
    });

    test('la foto nace de a poco mientras llegan los puntos (una sola animación)', async ({ page }) => {
      await page.goto('/#que-hacemos');
      await expect(page.locator('[data-dots-frame]')).toHaveAttribute('data-nitida', '1', { timeout: 8000 });
      const destino = rubros.findIndex((r, i) => i > 0 && r.media);
      const muestras = await page.evaluate(async (n) => {
        const l = document.querySelector<HTMLElement>('.rb__list')!;
        const it = l.querySelectorAll<HTMLElement>('[data-rubro]')[n];
        l.scrollLeft += it.getBoundingClientRect().left - l.getBoundingClientRect().left;
        const el = document.querySelector<HTMLElement>(`[data-dots-real="${n}"]`)!;
        const out: [number, number][] = [];
        const t0 = performance.now();
        while (performance.now() - t0 < 5000) {
          await new Promise((r) => setTimeout(r, 25));
          out.push([performance.now() - t0, Number(getComputedStyle(el).opacity)]);
          if (out.at(-1)![1] > 0.98) break;
        }
        return out;
      }, destino);
      const empieza = muestras.find(([, o]) => o > 0.05)![0];
      const termina = muestras.find(([, o]) => o > 0.95)![0];
      // Ni de golpe ni después: tarda en aparecer (≥ 0,5 s; de golpe serían ~25 ms) y pasa por muchos puntos intermedios.
      // Con las fotos reales (bitácora 52) y la compu cargada se midió 572 ms: el límite de 0,6 s fallaba sin motivo.
      expect(termina - empieza).toBeGreaterThanOrEqual(500);
      // (Por tiempo y no por cantidad de muestras: con la compu cargada se toman menos muestras y fallaba sin motivo.)
      const medio = muestras.filter(([, o]) => o > 0.1 && o < 0.9);
      expect(medio.length).toBeGreaterThan(3);
      expect(medio.at(-1)![0] - medio[0][0]).toBeGreaterThanOrEqual(300);
    });

    test('al pasar de rubro, la foto nítida se va, los puntos arman la nueva y vuelve nítida', async ({ page }) => {
      await page.goto('/#que-hacemos');
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      const frame = page.locator('[data-dots-frame]');
      await expect(frame).toHaveAttribute('data-nitida', '1', { timeout: 6000 });
      const destino = rubros.findIndex((r, i) => i > 0 && r.media);
      await page.locator('[data-rubros] .rb__list').evaluate((el, n) => {
        const item = el.querySelectorAll<HTMLElement>('[data-rubro]')[n];
        el.scrollLeft += item.getBoundingClientRect().left - el.getBoundingClientRect().left;
      }, destino);
      await expect(frame).toHaveAttribute('data-nitida', '0', { timeout: 2000 });
      await expect(frame).toHaveAttribute('data-nitida', '1', { timeout: 6000 });
      await expect.poll(() => opacidad(page.locator(`[data-dots-real="${destino}"]`))).toBeGreaterThan(0.95);
      expect(await opacidad(page.locator('[data-dots-real="0"]'))).toBeLessThan(0.05);
    });

    test('saltando varios rubros de una vez, las fotos del medio no aparecen', async ({ page }) => {
      await page.goto('/#que-hacemos');
      await expect(page.locator('[data-dots-frame]')).toHaveAttribute('data-nitida', '1', { timeout: 8000 });
      const medio = rubros.findIndex((r, i) => i > 1 && r.media);
      const max = await page.evaluate(async (m) => {
        const el = document.querySelector<HTMLElement>(`[data-dots-real="${m}"]`)!;
        document.querySelectorAll<HTMLElement>('[data-rubro-step]')[m + 3].click();
        let top = 0;
        const t0 = performance.now();
        while (performance.now() - t0 < 2500) { await new Promise((r) => setTimeout(r, 20)); top = Math.max(top, Number(getComputedStyle(el).opacity)); }
        return top;
      }, medio);
      expect(max).toBeLessThan(0.05);
    });

    test('un rubro sin foto termina con su nombre nítido (no hecho de puntos)', async ({ page }) => {
      await page.goto('/#que-hacemos');
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      const i = rubros.findIndex((r) => !r.media);
      await page.locator('[data-rubros] .rb__list').evaluate((el, n) => {
        const item = el.querySelectorAll<HTMLElement>('[data-rubro]')[n];
        el.scrollLeft += item.getBoundingClientRect().left - el.getBoundingClientRect().left;
      }, i);
      const palabra = page.locator(`[data-dots-word="${i}"]`);
      await expect(palabra).toHaveText(rubros[i].nombre);
      await expect.poll(() => opacidad(palabra), { timeout: 6000 }).toBeGreaterThan(0.95);
    });

    test('sin lupa: el dedo no abre agujeros en la foto', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-rubros]')!.offsetTop));
      await expect(page.locator('[data-dots-canvas]')).toHaveAttribute('data-gl', 'ok', { timeout: 8000 });
      await page.locator('[data-dots-frame]').dispatchEvent('pointermove', { pointerType: 'touch', clientX: 150, clientY: 150, bubbles: true });
      expect(await page.locator('[data-dots-frame]').evaluate((el) => el.style.getPropertyValue('--mx'))).toBe('');
    });
  });

  test('al volver a mitad de página, los rubros se arman igual', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-rubros]')!.offsetTop));
    await page.reload();
    await expect(page.locator('[data-rubros]')).toHaveClass(/is-dots/, { timeout: 5000 });
  });

  // Pedido del dueño (bitácora 27): ninguna flecha en ninguna página, ni escrita ni dibujada con CSS.
  test('ninguna página muestra flechas', async ({ page }) => {
    const flecha = /[←↑→↓↖↗↘↙⇐⇑⇒⇓⟵⟶⟹➔➜➝➞➟➠➡➤⬅⬆⬇»›]/;
    for (const url of ['/', '/destacados', '/nosotros', '/personalizado', '/preguntas-frecuentes']) {
      await page.goto(url);
      const textos = await page.evaluate(() => {
        const out: string[] = [document.body.innerText];
        for (const el of document.querySelectorAll('body *')) {
          for (const pseudo of ['::before', '::after']) out.push(getComputedStyle(el, pseudo).content);
        }
        return out.join(' ');
      });
      expect(textos.match(flecha), url).toBeNull();
    }
  });

  // Pedido del dueño (bitácora 29): de las fotos esparcidas a todas juntas en el medio, con un solo gesto (como los
  // pasos de Personalizado), no bajando de a poco. Y un gesto hacia arriba las vuelve a esparcir.
  test.describe('apertura en un solo gesto', () => {
    const op = (page: Page, sel: string) => page.evaluate((s) => Number(getComputedStyle(document.querySelector(s)!).opacity), sel);
    const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
    const juntas = async (page: Page) => {
      await expect.poll(() => op(page, '[data-ap-after]'), { timeout: 5000 }).toBeGreaterThan(0.95);
      await expect.poll(() => y(page)).toBeGreaterThan(await page.evaluate(() => innerHeight * 1.3));
      expect(await op(page, '[data-ap-copy]')).toBeLessThan(0.05);
    };
    const esparcidas = async (page: Page) => {
      await expect.poll(() => y(page), { timeout: 5000 }).toBeLessThan(3);
      await expect.poll(() => op(page, '[data-ap-copy]')).toBeGreaterThan(0.95);
    };

    test('con un poco de ruedita', async ({ page, isMobile }) => {
      test.skip(isMobile, 'la ruedita es de compu');
      await page.goto('/');
      // Trabajos se arma después del primer dibujo (bitácora 51): se espera a que esté todo listo.
      await page.waitForFunction(() => performance.getEntriesByName('unicum:trabajos-listo').length > 0);
      await page.waitForTimeout(200);
      await page.mouse.move(700, 450);
      await page.mouse.wheel(0, 60);
      await juntas(page);
      await page.waitForTimeout(400);
      await page.mouse.wheel(0, -60);
      await esparcidas(page);
    });

    // Bitácora 30: más lenta y más mágica. Las fotos llegan de a una (en ola, no todas juntas) por caminos curvos, cada
    // una con un destello al llegar, y "NUESTROS TRABAJOS" aparece al final.
    test('más lenta, en ola y con destello al llegar', async ({ page, isMobile }) => {
      test.skip(isMobile, 'la ruedita es de compu');
      await page.goto('/');
      // Trabajos se arma después del primer dibujo (bitácora 51): se espera a que esté todo listo.
      await page.waitForFunction(() => performance.getEntriesByName('unicum:trabajos-listo').length > 0);
      await page.waitForTimeout(200);
      await expect(page.locator('[data-ap-glow]')).toHaveCount(8);
      await page.mouse.move(700, 450);
      // El destello se tiene que notar (bitácora 31), sin exagerar (bitácora 32).
      await page.evaluate(() => {
        (window as any).__brillo = 0;
        const glows = [...document.querySelectorAll('[data-ap-glow]')];
        const mirar = () => { for (const g of glows) (window as any).__brillo = Math.max((window as any).__brillo, Number(getComputedStyle(g).opacity)); requestAnimationFrame(mirar); };
        mirar();
      });
      const t0 = Date.now();
      await page.mouse.wheel(0, 60);
      // A mitad de camino, unas fotos ya están casi en su lugar y otras todavía viajan.
      await page.waitForTimeout(900);
      const lejos = await page.locator('[data-ap-card]').evaluateAll((cs) => cs.map((c) => {
        const m = new DOMMatrix(getComputedStyle(c).transform);
        return Math.hypot(m.e, m.f);
      }));
      expect(Math.max(...lejos) - Math.min(...lejos)).toBeGreaterThan(40);
      await expect.poll(() => op(page, '[data-ap-after]'), { timeout: 6000, intervals: [100] }).toBeGreaterThan(0.95);
      // Bitácora 31: velocidad intermedia, entre la primera (1,4 s) y la muy lenta (3 s).
      const dura = Date.now() - t0;
      expect(dura).toBeGreaterThan(1600);
      expect(dura).toBeLessThan(2800);
      // Bitácora 32: un poco menos de destello (se nota, pero sin llegar a brillo completo).
      const brillo = await page.evaluate(() => (window as any).__brillo);
      expect(brillo).toBeGreaterThan(0.6);
      expect(brillo).toBeLessThan(0.8);
    });

    test('con un deslizamiento corto del dedo', async ({ page, isMobile }) => {
      test.skip(!isMobile, 'solo celular');
      await page.goto('/');
      // Trabajos se arma después del primer dibujo (bitácora 51): se espera a que esté todo listo.
      await page.waitForFunction(() => performance.getEntriesByName('unicum:trabajos-listo').length > 0);
      await page.waitForTimeout(200);
      const deslizar = (desde: number, hasta: number) => page.evaluate(([a, b]) => {
        const t = (yy: number) => new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: yy });
        window.dispatchEvent(new TouchEvent('touchstart', { touches: [t(a)], cancelable: true, bubbles: true }));
        window.dispatchEvent(new TouchEvent('touchmove', { touches: [t((a + b) / 2)], cancelable: true, bubbles: true }));
        window.dispatchEvent(new TouchEvent('touchmove', { touches: [t(b)], cancelable: true, bubbles: true }));
        window.dispatchEvent(new TouchEvent('touchend', { touches: [], cancelable: true, bubbles: true }));
      }, [desde, hasta]);
      await deslizar(600, 540);
      await juntas(page);
      await page.waitForTimeout(400);
      await deslizar(300, 360);
      await esparcidas(page);
    });
  });

  // Pedido del dueño (bitácora 33): de una sección a la siguiente, un solo gesto. Lo único con scroll libre es la galería.
  test.describe('un gesto por sección (la galería libre)', () => {
    // Dónde empieza y termina cada parte (si la sección queda fija, cuenta el espacio que ocupa mientras está fija).
    const lugares = (page: Page) => page.evaluate(() => {
      const caja = (el: Element) => { const b = el.parentElement?.classList.contains('pin-spacer') ? el.parentElement : el; const r = b.getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; };
      const q = (s: string) => document.querySelector(s)!;
      return {
        apFin: caja(q('[data-apertura]'))[1] - innerHeight,
        rubros: caja(q('[data-rubros]')),
        galeria: caja(q('[data-galeria]'))[0],
        galeriaFin: caja(q('.trabajos__more'))[1] - innerHeight,
        cierre: caja(q('[data-cierre]'))[0],
        fondo: document.documentElement.scrollHeight - innerHeight,
        vh: innerHeight,
      };
    });
    const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
    const llegaA = async (page: Page, destino: number) => {
      await expect.poll(() => y(page), { timeout: 6000 }).toBeGreaterThan(Math.round(destino) - 4);
      await expect.poll(() => y(page), { timeout: 6000 }).toBeLessThan(Math.round(destino) + 4);
      await page.waitForTimeout(500);
      expect(Math.abs((await y(page)) - destino)).toBeLessThan(4);
    };
    const ir = async (page: Page, destino: number) => {
      await page.evaluate((d) => window.scrollTo(0, d), Math.round(destino));
      await page.waitForTimeout(1500);
    };

    test('en compu: apertura → rubros → galería libre → cierre → final, de a un gesto', async ({ page, isMobile }) => {
      test.skip(isMobile, 'la ruedita es de compu');
      await page.goto('/');
      // Trabajos se arma después del primer dibujo (bitácora 51): se espera a que esté todo listo.
      await page.waitForFunction(() => performance.getEntriesByName('unicum:trabajos-listo').length > 0);
      await page.waitForTimeout(200);
      await page.mouse.move(700, 450);
      const rueda = async (dy: number) => { await page.mouse.wheel(0, dy); await page.waitForTimeout(100); };
      await rueda(60);
      let l = await lugares(page);
      await llegaA(page, l.apFin);
      await page.waitForTimeout(400);
      await rueda(60);
      l = await lugares(page);
      await llegaA(page, l.rubros[0]);
      // Del último rubro a la galería, un gesto.
      await ir(page, l.rubros[1] - l.vh);
      await rueda(60);
      await llegaA(page, l.galeria);
      // En la galería el scroll es libre: un poco de ruedita mueve un poco, no salta.
      await page.waitForTimeout(400);
      await rueda(120);
      await page.waitForTimeout(1200);
      const enGaleria = await y(page);
      expect(enGaleria).toBeGreaterThan(l.galeria + 40);
      expect(enGaleria).toBeLessThan(l.galeria + 400);
      // Al terminar la galería, un gesto lleva al cierre y otro al final de la página.
      await ir(page, l.galeriaFin);
      await rueda(60);
      await llegaA(page, l.cierre);
      await page.waitForTimeout(400);
      await rueda(60);
      await llegaA(page, l.fondo);
      // Y para arriba, de a un gesto también.
      await page.waitForTimeout(400);
      await rueda(-60);
      await llegaA(page, l.cierre);
    });

    // Revisión de código (bitácora 37): si otra animación reemplaza la de un gesto (por ejemplo, los rubros se acomodan
    // solos o el foco cae en un botón de rubro), la página no puede quedar trabada.
    test('si otra animación interrumpe un gesto, la página no queda trabada', async ({ page, isMobile }) => {
      test.skip(isMobile, 'la ruedita es de compu');
      await page.goto('/');
      // Trabajos se arma después del primer dibujo (bitácora 51): se espera a que esté todo listo.
      await page.waitForFunction(() => performance.getEntriesByName('unicum:trabajos-listo').length > 0);
      await page.waitForTimeout(200);
      await page.mouse.move(700, 450);
      let l = await lugares(page);
      await ir(page, l.rubros[1] - l.vh);
      l = await lugares(page);
      await page.mouse.wheel(0, 60);
      await page.waitForTimeout(150);
      // El foco cae en el botón del último rubro: los rubros vuelven a su lugar y cortan el gesto.
      await page.evaluate(() => { const b = [...document.querySelectorAll<HTMLElement>('[data-rubro] a')]; b[b.length - 1].focus(); });
      await page.waitForTimeout(2500);
      const antes = await y(page);
      await page.mouse.wheel(0, 60);
      await page.waitForTimeout(2000);
      expect(Math.abs((await y(page)) - antes)).toBeGreaterThan(40);
    });

    test('en celular, deslizar de costado sobre los rubros no salta de sección, y pellizcar para hacer zoom no se frena', async ({ page, isMobile }) => {
      test.skip(!isMobile, 'solo celular');
      await page.goto('/#que-hacemos');
      await page.waitForTimeout(2000);
      const antes = await y(page);
      const gesto = (puntos: [number, number][][]) => page.evaluate((ps) => {
        const t = (id: number, x: number, yy: number) => new Touch({ identifier: id, target: document.body, clientX: x, clientY: yy });
        const toques = (p: [number, number][]) => p.map(([x, yy], i) => t(i + 1, x, yy));
        window.dispatchEvent(new TouchEvent('touchstart', { touches: toques(ps[0]), cancelable: true, bubbles: true }));
        let frenado = false;
        for (const p of ps.slice(1)) {
          const m = new TouchEvent('touchmove', { touches: toques(p), cancelable: true, bubbles: true });
          window.dispatchEvent(m);
          frenado ||= m.defaultPrevented;
        }
        window.dispatchEvent(new TouchEvent('touchend', { touches: [], cancelable: true, bubbles: true }));
        return frenado;
      }, puntos);
      // De costado (con un poco de movimiento vertical, como un dedo real).
      expect(await gesto([[[320, 400]], [[280, 392]], [[200, 380]], [[120, 366]]])).toBe(false);
      // Pellizco con dos dedos.
      expect(await gesto([[[150, 400], [250, 450]], [[140, 380], [260, 470]], [[120, 340], [280, 510]]])).toBe(false);
      await page.waitForTimeout(1500);
      expect(Math.abs((await y(page)) - antes)).toBeLessThan(4);
    });

    test('en celular: un deslizamiento por sección, la galería libre', async ({ page, isMobile }) => {
      test.skip(!isMobile, 'solo celular');
      await page.goto('/');
      // Trabajos se arma después del primer dibujo (bitácora 51): se espera a que esté todo listo.
      await page.waitForFunction(() => performance.getEntriesByName('unicum:trabajos-listo').length > 0);
      await page.waitForTimeout(200);
      const deslizar = (desde: number, hasta: number) => page.evaluate(([a, b]) => {
        const t = (yy: number) => new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: yy });
        window.dispatchEvent(new TouchEvent('touchstart', { touches: [t(a)], cancelable: true, bubbles: true }));
        const m = new TouchEvent('touchmove', { touches: [t(b)], cancelable: true, bubbles: true });
        window.dispatchEvent(new TouchEvent('touchmove', { touches: [t((a + b) / 2)], cancelable: true, bubbles: true }));
        window.dispatchEvent(m);
        window.dispatchEvent(new TouchEvent('touchend', { touches: [], cancelable: true, bubbles: true }));
        return m.defaultPrevented;
      }, [desde, hasta]);
      await deslizar(600, 540);
      let l = await lugares(page);
      await llegaA(page, l.apFin);
      await page.waitForTimeout(400);
      await deslizar(600, 540);
      l = await lugares(page);
      await llegaA(page, l.rubros[0]);
      // Desde los rubros, cada deslizamiento lleva a la punta siguiente hasta llegar a la galería.
      for (let i = 0; i < 3 && (await y(page)) < l.galeria - 4; i++) {
        await page.waitForTimeout(400);
        await deslizar(600, 540);
        await page.waitForTimeout(1600);
      }
      await llegaA(page, l.galeria);
      // En la galería, el dedo mueve la página normal (no se frena el gesto).
      await page.waitForTimeout(400);
      expect(await deslizar(600, 540)).toBe(false);
      await ir(page, l.galeriaFin);
      await deslizar(600, 540);
      await llegaA(page, l.cierre);
    });
  });

  test('la apertura invita a deslizar y mirar con atención', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.ap__lead')).toHaveText('Deslizá y mirá con atención.');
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

    test('un rubro sin foto muestra su nombre en el recuadro de la foto', async ({ page }) => {
      await page.goto('/');
      const pantalones = page.locator('[data-rubro]', { has: page.getByRole('heading', { name: 'Pantalones', exact: true }) });
      await pantalones.scrollIntoViewIfNeeded();
      await expect(pantalones.locator('[data-sin-foto]')).toBeVisible();
      await expect(pantalones.locator('img')).toHaveCount(0);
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
