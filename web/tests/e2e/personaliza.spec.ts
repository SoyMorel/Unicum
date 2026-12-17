import { test, expect, type Page } from '@playwright/test';
import { prepare, waitHydrated } from './helpers';

// Bitácora 35: los pasos cuentan el proceso real (idea, armarla, la mostramos gratis por WhatsApp, la hacemos).
const PASOS = ['Contanos tu idea', 'Armala acá', 'Te mostramos cómo queda', 'La hacemos y es tuya'];

test('la historia muestra el título y los 4 pasos', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado');
  await expect(page.locator('[data-chapter]')).toHaveCount(5);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Personalizá');
  for (const t of PASOS) {
    // Los que todavía no entraron en pantalla están ocultos por la animación: se buscan igual.
    await expect(page.getByRole('heading', { name: t, includeHidden: true })).toBeAttached();
  }
});

test('con "reducir movimiento" los pasos se ven fijos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prepare(page);
  await page.goto('/personalizado');
  const step = page.getByRole('heading', { name: 'Contanos tu idea' });
  await step.scrollIntoViewIfNeeded();
  await expect(step).toBeVisible();
  await expect(step).toHaveCSS('opacity', '1');
});

async function scriptBodies(page: Page, path: string) {
  const bodies: Promise<string>[] = [];
  const onResponse = (r: import('@playwright/test').Response) => {
    if (r.request().resourceType() === 'script') bodies.push(r.text().catch(() => ''));
  };
  page.on('response', onResponse);
  await page.goto(path);
  await page.mouse.move(10, 10); // en celular, el cielo se arma recién al primer movimiento
  await page.waitForLoadState('networkidle');
  page.off('response', onResponse);
  return (await Promise.all(bodies)).join('\n');
}

test('Personalizá carga GSAP, Lenis y las partículas', async ({ page }) => {
  await prepare(page);
  const custom = await scriptBodies(page, '/personalizado');
  expect(custom).toMatch(/ScrollTrigger/);
  expect(custom).toMatch(/lenis-smooth/);
  expect(custom).toMatch(/gl_PointSize/);
});

async function openBuilder(page: Page) {
  await prepare(page);
  await page.goto('/personalizado#armador');
  const b = page.locator('[data-builder]');
  await b.scrollIntoViewIfNeeded();
  await waitHydrated(b);
  return b;
}

const option = (b: import('@playwright/test').Locator, text: string) =>
  b.locator('label').filter({ hasText: new RegExp(`^${text}$`) });

const sentMessage = async (page: Page) => {
  const opened = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened);
  expect(opened).toHaveLength(1);
  expect(opened[0]).toMatch(/^https:\/\/wa\.me\/5491131514981\?text=/);
  return decodeURIComponent(opened[0].split('?text=')[1]);
};

test('el diseño viaja directo a WhatsApp, sin carrito ni precios', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Campera').click();
  await b.locator('[data-version]').selectOption({ label: 'Con cierre niño' });
  await option(b, '10').click();
  await option(b, 'Espalda').click(); // "Frente" viene marcado
  await b.getByLabel(/Contanos tu idea/).fill('Letras doradas');
  await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
  const text = await sentMessage(page);
  expect(text).toBe(
    '¡Hola Unicum! Quiero mi diseño personalizado:\n• Campera con cierre niño, color negro, talle 10, estampa: frente + espalda\n  Notas: Letras doradas\nTe paso mi dibujo o mi logo por acá.',
  );
  expect(text).not.toContain('$');
});

test('el armador no muestra precios', async ({ page }) => {
  const b = await openBuilder(page);
  await expect(b).not.toContainText('$');
  await expect(b.locator('[data-version] option').first()).not.toContainText('desde');
});

test('sin zona de estampa no se puede agregar', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Frente').click(); // desmarca la única zona
  await expect(b.getByRole('button', { name: 'Quiero mi diseño' })).toBeDisabled();
  await expect(b.getByText('Elegí al menos una zona de estampa.')).toBeVisible();
});

test('al cambiar de prenda, color y talle pasan a uno válido', async ({ page }) => {
  const b = await openBuilder(page);
  await option(b, 'Remera').click();
  await option(b, 'Blanco').click();
  await option(b, 'Buzo').click(); // el buzo es solo negro
  await expect(b.getByRole('radio', { name: 'Negro' })).toBeChecked();
  await expect(b.getByRole('radio', { name: 'Blanco' })).toHaveCount(0);
  await expect(b.getByRole('button', { name: 'Quiero mi diseño' })).toBeEnabled();
});

// Bitácora 38: el armador nuevo. La persona sube su dibujo, lo ve puesto en la prenda (con el fondo sacado si es liso),
// y al mandarlo se guarda la foto de la prenda y se abre WhatsApp. Todo pasa en su navegador: no se sube a ningún lado.
const PRENDAS = ['Remera', 'Chomba', 'Musculosa', 'Buzo', 'Campera', 'Short', 'Pantalón', 'Gorra', 'Almohadón'];

// Un logo negro sobre fondo blanco, hecho en el navegador (PNG).
async function logo(page: Page) {
  const b64 = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 120; c.height = 80;
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff'; x.fillRect(0, 0, 120, 80);
    x.fillStyle = '#000'; x.fillRect(30, 20, 60, 40);
    return c.toDataURL('image/png').split(',')[1];
  });
  return { name: 'mi-logo.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') };
}
const subir = (b: import('@playwright/test').Locator) => b.locator('input[type="file"]');

test.describe('armador con tu dibujo', () => {
  test('ofrece las 9 prendas; negro en la ropa, blanco en remera, chomba y musculosa, y el almohadón solo blanco', async ({ page }) => {
    const b = await openBuilder(page);
    await expect(b.locator('input[name="custom-garment"]')).toHaveCount(PRENDAS.length);
    for (const p of PRENDAS) {
      await option(b, p).click();
      if (p === 'Almohadón') {
        await expect(b.getByRole('radio', { name: 'Blanco' })).toBeChecked();
        await expect(b.getByRole('radio', { name: 'Negro' })).toHaveCount(0);
        continue;
      }
      await expect(b.getByRole('radio', { name: 'Negro' })).toBeVisible();
      await expect(b.getByRole('radio', { name: 'Blanco' })).toHaveCount(['Remera', 'Chomba', 'Musculosa'].includes(p) ? 1 : 0);
    }
  });

  test('la gorra no tiene "pecho chico" ni talle para elegir', async ({ page }) => {
    const b = await openBuilder(page);
    await option(b, 'Pecho chico').click();
    await option(b, 'Gorra').click();
    await expect(option(b, 'Pecho chico')).toHaveCount(0);
    await expect(b.getByText('4. Talle')).toHaveCount(0);
    await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
    expect(await sentMessage(page)).toContain('• Gorra, color negro, estampa: frente');
  });

  test('short, pantalón, gorra y almohadón no tienen espalda (bitácora 53)', async ({ page }) => {
    const b = await openBuilder(page);
    await b.getByRole('button', { name: 'Espalda' }).click();
    for (const p of ['Short', 'Pantalón', 'Gorra', 'Almohadón']) {
      await option(b, p).click();
      await expect(b.getByRole('button', { name: 'Espalda' }), p).toHaveCount(0);
      await expect(option(b, 'Espalda'), p).toHaveCount(0);
    }
    await option(b, 'Remera').click();
    await expect(b.getByRole('button', { name: 'Espalda' })).toHaveCount(1);
  });

  test('el almohadón: blanco, sin talle, estampa adelante', async ({ page }) => {
    const b = await openBuilder(page);
    await option(b, 'Almohadón').click();
    await expect(b.getByText('4. Talle')).toHaveCount(0);
    await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
    expect(await sentMessage(page)).toContain('• Almohadón, color blanco, estampa: frente');
  });

  test('subís tu dibujo, lo ves puesto en la prenda y se le saca el fondo', async ({ page }) => {
    const b = await openBuilder(page);
    await subir(b).setInputFiles(await logo(page));
    const puesto = b.locator('[data-dibujo]');
    await expect(puesto).toHaveCount(1);
    await expect(puesto).toBeVisible();
    await expect(b.getByRole('checkbox', { name: 'Sacar el fondo' })).toBeChecked();
    await expect(b.getByText(/antes de estampar/)).toBeVisible();
    // El fondo blanco se fue y el aire de alrededor se recortó: queda justo el rectángulo negro (60 x 40).
    const medida = await puesto.evaluate(async (img: HTMLImageElement) => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; });
    expect(medida).toEqual([60, 40]);
    // Con el dibujo puesto ya no se ve el marco de puntos (tampoco en la prenda blanca).
    await option(b, 'Blanco').click();
    await expect(b.locator('.lienzo__zona').first()).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    // Con la espalda elegida, al ver la espalda también está puesto.
    await option(b, 'Espalda').click();
    await expect(b.locator('[data-dibujo]')).toHaveCount(1);
    await expect(b.getByRole('button', { name: 'Espalda' })).toHaveAttribute('aria-pressed', 'true');
    // Se puede volver a dejar el fondo.
    await b.getByRole('checkbox', { name: 'Sacar el fondo' }).uncheck();
    await expect(b.getByRole('checkbox', { name: 'Sacar el fondo' })).not.toBeChecked();
  });

  test('al mandarlo, se guarda la foto de tu prenda y WhatsApp avisa que la mandás', async ({ page }) => {
    const b = await openBuilder(page);
    await subir(b).setInputFiles(await logo(page));
    await expect(b.locator('[data-dibujo]')).toHaveCount(1);
    await expect(b.getByText(/se guarda la foto de tu prenda/)).toBeVisible();
    const bajada = page.waitForEvent('download');
    await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
    const d = await bajada;
    expect(d.suggestedFilename()).toBe('unicum-mi-prenda.png');
    // Bitácora 42: antes de abrir WhatsApp, un cartel avisa que la foto quedó guardada para mandarla por el chat.
    const cartel = page.getByRole('dialog', { name: /foto de tu prenda/i });
    await expect(cartel).toBeVisible();
    await expect(cartel).toContainText(/galería/);
    await expect(cartel.locator('img')).toHaveAttribute('src', /^blob:/);
    expect(await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened)).toHaveLength(0);
    await cartel.getByRole('button', { name: 'Ir a WhatsApp' }).click();
    await expect(cartel).toBeHidden();
    const text = await sentMessage(page);
    expect(text.split('\n').at(-1)).toBe('Te mando la foto de mi prenda armada.');
  });

  test('el cartel se puede cerrar sin ir a WhatsApp', async ({ page }) => {
    const b = await openBuilder(page);
    await subir(b).setInputFiles(await logo(page));
    await expect(b.locator('[data-dibujo]')).toHaveCount(1);
    await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
    const cartel = page.getByRole('dialog', { name: /foto de tu prenda/i });
    await expect(cartel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(cartel).toBeHidden();
    expect(await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened)).toHaveLength(0);
  });

  test('sin dibujo no hay cartel: va directo a WhatsApp', async ({ page }) => {
    const b = await openBuilder(page);
    await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect((await sentMessage(page)).split('\n').at(-1)).toBe('Te paso mi dibujo o mi logo por acá.');
  });

  test('si el archivo no es una imagen, avisa con palabras simples', async ({ page }) => {
    const b = await openBuilder(page);
    await subir(b).setInputFiles({ name: 'nota.txt', mimeType: 'text/plain', buffer: Buffer.from('hola') });
    await expect(b.getByRole('alert')).toContainText('No pudimos abrir esa imagen');
    await expect(b.locator('[data-dibujo]')).toHaveCount(0);
  });

  // Bitácora 63: fotos gigantes y fallas al armar la foto.
  test('una foto gigante (más de 50 megapíxeles) se frena con un aviso simple, sin trabar la página', async ({ page }) => {
    const b = await openBuilder(page);
    const b64 = await page.evaluate(async () => {
      const c = new OffscreenCanvas(7200, 7200);
      const x = c.getContext('2d')!;
      x.fillStyle = '#fff'; x.fillRect(0, 0, 7200, 7200);
      const blob = await c.convertToBlob({ type: 'image/png' });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(s);
    });
    await subir(b).setInputFiles({ name: 'gigante.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
    await expect(b.getByRole('alert')).toContainText('muy pesada');
    await expect(b.locator('[data-dibujo]')).toHaveCount(0);
  });

  test('si la foto de la prenda no se puede armar, igual se puede mandar el pedido', async ({ page }) => {
    // Falla solo el armado de la foto grande de la prenda (el dibujo chico se abre bien).
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (cb, ...rest) {
        if (this.width >= 500) { cb(null); return; }
        return original.call(this, cb, ...rest);
      };
    });
    const b = await openBuilder(page);
    await subir(b).setInputFiles(await logo(page));
    await expect(b.locator('[data-dibujo]')).toHaveCount(1);
    const enviar = b.getByRole('button', { name: 'Quiero mi diseño' });
    await expect(enviar).toBeEnabled();
    await enviar.click();
    expect((await sentMessage(page)).split('\n').at(-1)).toBe('Te paso mi dibujo o mi logo por acá.');
  });

  test('se puede sacar el dibujo y volver a empezar', async ({ page }) => {
    const b = await openBuilder(page);
    await subir(b).setInputFiles(await logo(page));
    await expect(b.locator('[data-dibujo]')).toHaveCount(1);
    await b.getByRole('button', { name: 'Sacar dibujo' }).click();
    await expect(b.locator('[data-dibujo]')).toHaveCount(0);
    await b.getByRole('button', { name: 'Quiero mi diseño' }).click();
    expect((await sentMessage(page)).split('\n').at(-1)).toBe('Te paso mi dibujo o mi logo por acá.');
  });
});

test('si el script de animación no carga, los textos igual se ven', async ({ page }) => {
  await page.route(/ScrollStory.*\.js$/, (route) => route.abort());
  await prepare(page);
  await page.goto('/personalizado');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
  const step = page.getByRole('heading', { name: 'Contanos tu idea' });
  await step.scrollIntoViewIfNeeded();
  await expect(step).toHaveCSS('opacity', '1');
});

test('el fondo de partículas se dibuja (WebGL) y no hay video', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado');
  await page.mouse.move(10, 10); // en celular, el cielo se arma recién al primer movimiento
  await expect(page.locator('[data-page-particles] canvas')).toHaveCount(1);
  await expect(page.locator('[data-story] video')).toHaveCount(0);
});

test.describe('historia paso a paso', () => {
  const chapterTop = (page: Page, i: number) => page.evaluate((n) => {
    const c = document.querySelectorAll<HTMLElement>('[data-chapter]')[n];
    return Math.round(c.getBoundingClientRect().top + scrollY);
  }, i);
  const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
  const step = (page: Page) => page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).dataset.step);

  test('un poco de ruedita pasa directo al paso siguiente y las partículas cambian', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await expect.poll(() => step(page)).toBe('0');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 60);
    const top1 = await chapterTop(page, 1);
    await expect.poll(() => y(page)).toBeGreaterThan(top1 - 4);
    await page.waitForTimeout(600);
    expect(Math.abs((await y(page)) - top1)).toBeLessThan(4);
    await expect.poll(() => step(page)).toBe('1');

    await page.waitForTimeout(400);
    await page.mouse.wheel(0, 60);
    const top2 = await chapterTop(page, 2);
    await expect.poll(() => y(page)).toBeGreaterThan(top2 - 4);

    await page.waitForTimeout(1500);
    await page.mouse.wheel(0, -60);
    await expect.poll(() => y(page)).toBeLessThan(top2 - 100);
    await page.waitForTimeout(1500);
    expect(Math.abs((await y(page)) - top1)).toBeLessThan(4);
  });

  test('con las flechas del teclado también se pasa de paso', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'teclado de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await page.waitForTimeout(500);
    await page.keyboard.press('ArrowDown');
    const top1 = await chapterTop(page, 1);
    await expect.poll(() => y(page)).toBeGreaterThan(top1 - 4);
  });

  test('en celular, deslizar un poco pasa al paso siguiente', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'solo celular');
    await prepare(page);
    await page.goto('/personalizado');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const touch = (yy: number) => new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: yy });
      window.dispatchEvent(new TouchEvent('touchstart', { touches: [touch(600)], cancelable: true, bubbles: true }));
      window.dispatchEvent(new TouchEvent('touchmove', { touches: [touch(560)], cancelable: true, bubbles: true }));
      window.dispatchEvent(new TouchEvent('touchend', { touches: [], cancelable: true, bubbles: true }));
    });
    const top1 = await chapterTop(page, 1);
    await expect.poll(() => y(page)).toBeGreaterThan(top1 - 4);
  });

  test('después del último paso, el siguiente gesto sale de la historia hacia el armador', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await page.mouse.move(700, 450);
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(1600); }
    const top4 = await chapterTop(page, 4);
    expect(Math.abs((await y(page)) - top4)).toBeLessThan(4);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => y(page)).toBeGreaterThan(top4 + 100);
  });

  test('en "Te mostramos cómo queda" las estrellas dibujan la remera con "tu idea" (sin foto encima)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await expect(page.locator('[data-story-product]')).toHaveCount(0);
    await page.mouse.move(700, 450);
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(1600); }
    await expect.poll(() => step(page)).toBe('3');
    await expect(page.locator('[data-page-particles] .particles')).toHaveAttribute('data-shape', 'tee-idea');
  });

  test('con "reducir movimiento" se scrollea normal, sin saltos de paso', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepare(page);
    await page.goto('/personalizado');
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 60);
    await page.waitForTimeout(1200);
    expect(await y(page)).toBeLessThan(200);
  });
});

test.describe('diseño de los pasos', () => {
  test('cada paso tiene su posición, número y palabra destacada', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const chapters = page.locator('[data-chapter]');
    const positions = await chapters.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.pos));
    expect(new Set(positions).size).toBeGreaterThan(2); // no todos en el mismo lugar
    await expect(chapters.nth(1).locator('.story__num')).toHaveText('01');
    await expect(chapters.nth(1).locator('.story__accent')).toHaveText('idea');
    // La palabra destacada no rompe el título para lectores de pantalla.
    await expect(page.getByRole('heading', { name: 'Contanos tu idea', includeHidden: true })).toBeAttached();
    // Bitácora 35: sin "PASO 1" encima del número grande (se leía como tachado): el número ya lo dice.
    await expect(chapters.locator('.story__kicker')).toHaveCount(1); // solo el de la portada
  });

  test('el indicador de pasos muestra el actual y permite saltar a otro', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const rail = page.getByRole('navigation', { name: 'Pasos' });
    const dots = rail.getByRole('button');
    await expect(dots).toHaveCount(6);
    await expect(dots.nth(1)).toHaveAttribute('aria-label', 'Ir a: Paso 1, Contanos tu idea');
    await expect(dots.nth(0)).toHaveAttribute('aria-current', 'step');
    await dots.nth(2).click();
    await expect.poll(() => page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).dataset.step)).toBe('2');
    await expect(dots.nth(2)).toHaveAttribute('aria-current', 'step');
    await expect(dots.nth(0)).not.toHaveAttribute('aria-current', 'step');
  });

  test('la pista para deslizar se ve al principio y se va al avanzar', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'se usa el teclado');
    await prepare(page);
    await page.goto('/personalizado');
    const hint = page.locator('[data-story-hint]');
    await expect(hint).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(hint).toHaveCSS('opacity', '0');
  });
});

test('la historia no hace la página más ancha que la pantalla', async ({ page }) => {
  await prepare(page);
  await page.goto('/personalizado');
  await page.waitForTimeout(1500);
  const { vw, sw } = await page.evaluate(() => ({ vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth }));
  expect(sw).toBeLessThanOrEqual(vw);
});

test.describe('de la historia al armador', () => {
  const y = (page: Page) => page.evaluate(() => Math.round(scrollY));
  const builderTop = (page: Page) => page.evaluate(() => Math.round(document.getElementById('armador')!.getBoundingClientRect().top + scrollY));
  const step = (page: Page) => page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).dataset.step);

  test('el último gesto lleva al armador y uno para arriba vuelve al último paso', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'la ruedita es de escritorio');
    await prepare(page);
    await page.goto('/personalizado');
    await page.mouse.move(700, 450);
    for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(1700); }
    const top = await builderTop(page);
    expect(Math.abs((await y(page)) - top)).toBeLessThan(4);
    await expect.poll(() => step(page)).toBe('5');
    await page.mouse.wheel(0, -60);
    await expect.poll(() => step(page)).toBe('4');
    await expect.poll(() => y(page)).toBeLessThan(top - 100);
  });

  test('en el último paso hay un botón que lleva al armador', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'se usa el teclado para llegar');
    await prepare(page);
    await page.goto('/personalizado');
    for (let i = 0; i < 4; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(1600); }
    const cta = page.getByRole('link', { name: 'Armá tu prenda' });
    await expect(cta).toBeVisible();
    await cta.click();
    await expect.poll(async () => Math.abs((await y(page)) - (await builderTop(page)))).toBeLessThan(4);
  });

  test('el último punto del indicador salta al armador', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    await page.getByRole('navigation', { name: 'Pasos' }).getByRole('button').last().click();
    await expect.poll(async () => Math.abs((await y(page)) - (await builderTop(page)))).toBeLessThan(4);
  });

  test('el armador comparte el fondo de partículas y el estilo de los pasos', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado#armador');
    // Bitácora 35: el armador ya no es un "04" después del final: es el lugar del paso 2 ("Armala acá").
    await expect(page.locator('#armador .story__num')).toHaveCount(0);
    await expect(page.locator('#armador .story__accent')).toHaveText('prenda');
    const fixed = await page.locator('[data-page-particles]').evaluate((e) => getComputedStyle(e).position);
    expect(fixed).toBe('fixed');
  });
});

test('en pantallas anchas el armador ocupa todo el ancho (el velo llega a los bordes)', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await prepare(page);
  await page.goto('/personalizado#armador');
  const box = await page.locator('#armador').boundingBox();
  expect(Math.round(box!.x)).toBe(0);
  expect(Math.round(box!.width)).toBeGreaterThanOrEqual(1900);
  // El contenido sigue centrado como antes (no se pega a los bordes).
  const head = await page.locator('#armador .custom__head').boundingBox();
  expect(head!.x).toBeGreaterThan(300);
});

test('en celular el armador usa el margen normal (no el del menú lateral de compu)', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'solo celular');
  await prepare(page);
  await page.goto('/personalizado#armador');
  const head = await page.locator('#armador .custom__head').boundingBox();
  expect(head!.x).toBeLessThan(40);
});

test.describe('simetría', () => {
  // Centro real de las letras: el espaciado deja un hueco después de la última letra, se descuenta.
  const inkCenters = (page: Page, selector: string) => page.locator(selector).evaluateAll((els) => els.map((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0;
    return Math.round((r.left + r.right - ls) / 2);
  }));

  test('la portada está centrada en la pantalla', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    await page.waitForTimeout(800);
    const mid = await page.evaluate(() => document.documentElement.clientWidth / 2);
    const centers = await inkCenters(page, '.story__chapter--intro .story__kicker, .story__chapter--intro .story__title, .story__chapter--intro .story__text');
    for (const c of centers) expect(Math.abs(c - mid)).toBeLessThanOrEqual(3);
  });

  test('el título del armador está centrado en la pantalla', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'en celular va alineado a la izquierda');
    await prepare(page);
    await page.goto('/personalizado#armador');
    await page.waitForTimeout(800);
    const mid = await page.evaluate(() => document.documentElement.clientWidth / 2);
    const centers = await inkCenters(page, '#armador .story__kicker, #armador .custom__title');
    for (const c of centers) expect(Math.abs(c - mid)).toBeLessThanOrEqual(3);
  });

  test('la palabra destacada usa la misma tipografía que el título', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const [accent, title] = await Promise.all([
      page.locator('.story__accent').first().evaluate((e) => getComputedStyle(e).fontFamily),
      page.locator('.story__accent').first().evaluate((e) => getComputedStyle(e.closest('h2, h1')!).fontFamily),
    ]);
    expect(accent).toBe(title);
  });
});

test.describe('carga del fondo', () => {
  // En compu el fondo se arma enseguida y la pantalla de carga lo espera. En celular, ver el test de abajo.
  test.beforeEach(({ isMobile }) => { test.skip(isMobile, 'en celular el fondo se arma al primer movimiento'); });

  // Bitácora 44: al revés que antes. Armar el cielo debajo de la pantalla de carga trababa la animación del logo; ahora
  // se arma cuando la pantalla de carga se va (y aparece con su fundido).
  test('en la primera visita el cielo se arma cuando se va la pantalla de carga', async ({ page }) => {
    // Sin prepare(): es la primera visita de la sesión, así que aparece el loader.
    await page.goto('/personalizado');
    await expect(page.locator('#preloader')).toBeVisible();
    await page.waitForTimeout(1000);
    expect(await page.locator('[data-page-particles] canvas').count()).toBe(0);
    await expect(page.locator('#preloader')).toHaveClass(/is-hidden/, { timeout: 6000 });
    await expect(page.locator('[data-page-particles] .particles.is-ready')).toHaveCount(1, { timeout: 6000 });
  });

  test('las partículas arrancan enseguida (sin espera artificial)', async ({ page }) => {
    await prepare(page);
    const start = Date.now();
    await page.goto('/personalizado');
    await expect(page.locator('[data-page-particles] .particles.is-ready')).toHaveCount(1, { timeout: 6000 });
    expect(Date.now() - start).toBeLessThan(2500);
  });
});

test.describe('partículas que dibujan', () => {
  const morph = (page: Page) => page.evaluate(() => (window as unknown as { __particlesMorph?: number }).__particlesMorph ?? -1);
  const shape = (page: Page) => page.locator('[data-page-particles] .particles').getAttribute('data-shape');

  test('cada paso dibuja su figura y en el armador se sueltan', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'se usa el teclado');
    await prepare(page);
    await page.goto('/personalizado');
    await expect(page.locator('[data-page-particles] .particles.is-ready')).toHaveCount(1, { timeout: 6000 });
    expect(await morph(page)).toBeLessThan(0.05);
    for (const name of ['idea', 'tee', 'tee-idea', 'regalo']) {
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(1300);
      expect(await shape(page)).toBe(name);
      await expect.poll(() => morph(page), { timeout: 6000 }).toBeGreaterThan(0.95);
    }
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => shape(page)).toBe('');
    await expect.poll(() => morph(page), { timeout: 6000 }).toBeLessThan(0.05);
  });
});

test.describe('fondo robusto', () => {
  test('si el navegador pierde el 3D, las partículas se vuelven a armar solas', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    await page.mouse.move(10, 10); // en celular, el cielo se arma recién al primer movimiento
    const particles = page.locator('[data-page-particles] .particles');
    await expect(particles).toHaveAttribute('data-gl', 'ok', { timeout: 6000 });
    // Simula lo que hace Chrome cuando se queda sin contextos 3D: lo pierde y después lo devuelve.
    await page.evaluate(() => {
      const gl = document.querySelector<HTMLCanvasElement>('[data-page-particles] canvas')!.getContext('webgl2') as WebGL2RenderingContext;
      const ext = gl.getExtension('WEBGL_lose_context')!;
      (window as unknown as { __ext: WEBGL_lose_context }).__ext = ext;
      ext.loseContext();
    });
    await expect(particles).toHaveAttribute('data-gl', 'lost');
    await page.evaluate(() => (window as unknown as { __ext: WEBGL_lose_context }).__ext.restoreContext());
    await expect(particles).toHaveAttribute('data-gl', 'ok', { timeout: 6000 });
    await expect(page.locator('[data-page-particles] canvas')).toHaveCount(1);
  });
});

// Velocidad en celular: armar el cielo 3D al abrir costaba ~0,45 s de trabajo y bajaba Lighthouse a 86.
// En celular el cielo se arma recién cuando la persona se mueve (como en Trabajos). (Bitácora 48: con la pantalla de
// carga simple ya vista en esta visita.)
test('en celular, Personalizá arma el cielo al moverse', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo celular');
  await prepare(page);
  await page.goto('/personalizado');
  expect(await page.locator('#preloader').isVisible()).toBe(false);
  await page.waitForTimeout(800);
  await expect(page.locator('[data-page-particles] canvas')).toHaveCount(0);
  await page.mouse.wheel(0, 200);
  await page.evaluate(() => window.scrollBy(0, 200));
  await expect(page.locator('[data-page-particles] .particles.is-ready')).toHaveCount(1, { timeout: 6000 });
});

// Bitácora 35: arreglos de la revisión de "El proceso".
test.describe('El proceso, revisado', () => {
  test('textos simples: sin palabras técnicas ni pedir pago antes de tiempo', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const texto = await page.evaluate(() => document.body.innerText);
    for (const palabra of [/PNG/, /contra entrega/i, /DTF/, /Aboná/, /buzo bebé/i, /tamaño real/i]) expect(texto).not.toMatch(palabra);
    await expect(page.locator('[data-chapter]').nth(4)).toContainText('7 días');
    await expect(page.locator('[data-chapter]').nth(3)).toContainText('gratis');
  });

  test('desde la portada se puede ir directo al armador', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const atajo = page.getByRole('link', { name: 'Ir directo a armarla' });
    await expect(atajo).toBeVisible();
    await expect(atajo).toHaveAttribute('href', '#armador');
    await atajo.click();
    await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById('armador')!.getBoundingClientRect().top))).toBeLessThan(4);
  });

  test('la pista para deslizar es la rasqueta que imprime "los 4 pasos" (sin la línea genérica)', async ({ page }) => {
    await prepare(page);
    await page.goto('/personalizado');
    const hint = page.locator('[data-story-hint]');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText('Deslizá y mirá los 4 pasos');
    await expect(hint.locator('.story__blade')).toHaveCount(1);
    await expect(page.locator('.story__hint-line')).toHaveCount(0);
  });

  test('en celular la portada no deja media pantalla vacía arriba', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'solo celular');
    await prepare(page);
    await page.goto('/personalizado');
    const box = await page.locator('.story__chapter--intro .story__title').boundingBox();
    const vh = await page.evaluate(() => innerHeight);
    expect(box!.y + box!.height / 2).toBeLessThan(vh * 0.62);
  });

  test('en celular los puntos del indicador se pueden tocar cómodos (44 px)', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'solo celular');
    await prepare(page);
    await page.goto('/personalizado');
    const sizes = await page.locator('.story__dot').evaluateAll((ds) => ds.map((d) => d.getBoundingClientRect()).map((r) => Math.min(r.width, r.height)));
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(44);
  });

  // Bitácora 69 (pedido del dueño): el texto de los pasos quedaba a mitad de pantalla, sobraba lugar abajo y la figura
  // de partículas quedaba chica y tapada por el menú. Ahora el texto se apoya abajo (sin pisar el botón de WhatsApp)
  // y deja arriba el lugar para la figura.
  test('en celular el texto de cada paso va abajo y deja arriba lugar para la figura', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'solo celular');
    await prepare(page);
    await page.goto('/personalizado');
    const vh = await page.evaluate(() => innerHeight);
    const pasos = await page.locator('[data-chapter]').evaluateAll((chs) => chs.slice(1).map((ch) => {
      const r0 = ch.getBoundingClientRect();
      const vis = [...ch.children].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.getBoundingClientRect());
      return { arriba: vis[0].top - r0.top, abajo: vis[vis.length - 1].bottom - r0.top };
    }));
    const wa = await page.locator('.wa').boundingBox();
    for (const p of pasos) {
      expect(p.abajo).toBeLessThanOrEqual(wa!.y + 8);
      expect(p.abajo).toBeGreaterThan(vh - 150);
      expect(p.arriba).toBeGreaterThan(vh * 0.4);
    }
  });

  test('con "reducir movimiento", las figuras aparecen igual (quietas) al llegar a cada paso', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'el hueco vacío se veía en celular');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepare(page);
    await page.goto('/personalizado');
    await page.mouse.move(20, 20);
    await page.locator('[data-chapter]').nth(1).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(page.locator('[data-page-particles] .particles')).toHaveAttribute('data-shape', 'idea', { timeout: 6000 });
    await page.locator('[data-chapter]').nth(2).evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect(page.locator('[data-page-particles] .particles')).toHaveAttribute('data-shape', 'tee', { timeout: 6000 });
  });

  test('después de tocar un punto del indicador, las flechas siguen pasando de paso', async ({ page, isMobile }) => {
    test.skip(isMobile, 'teclado de compu');
    await prepare(page);
    await page.goto('/personalizado');
    await page.getByRole('navigation', { name: 'Pasos' }).getByRole('button').nth(1).click();
    await page.waitForTimeout(1500);
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).dataset.step)).toBe('2');
  });

  test('con el foco en el atajo de la portada, la flecha abajo igual pasa de paso', async ({ page, isMobile }) => {
    test.skip(isMobile, 'teclado de compu');
    await prepare(page);
    await page.goto('/personalizado');
    await page.getByRole('link', { name: 'Ir directo a armarla' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.evaluate(() => (document.querySelector('[data-story]') as HTMLElement).dataset.step)).toBe('1');
  });
});
