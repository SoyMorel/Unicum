import { expect, type Locator, type Page } from '@playwright/test';

// Saltea el preloader y captura window.open (el link de WhatsApp) en window.__opened.
// El aviso de cookies ya contestado ("no"), para que no tape nada; las pruebas del aviso pasan { cookies: 'sin-contestar' }.
export async function prepare(page: Page, opts: { cookies?: 'sin-contestar' } = {}) {
  // Las pruebas no le mandan visitas falsas al Google Analytics real.
  await page.route(/googletagmanager\.com|google-analytics\.com/, (route) => route.abort());
  if (opts.cookies !== 'sin-contestar') {
    await page.addInitScript(() => { try { if (!localStorage.getItem('unicum:cookies')) localStorage.setItem('unicum:cookies', 'no'); } catch { /* */ } });
  }
  await page.addInitScript(() => {
    try { sessionStorage.setItem('unicum:sin-carga', '1'); } catch { /* */ }
    // Sin modo liviano automático: con la compu cargada por las pruebas en paralelo, se activaba sin motivo.
    try { sessionStorage.setItem('unicum:liviano', 'no'); } catch { /* */ }
    const w = window as unknown as { __opened: string[] };
    w.__opened = [];
    window.open = ((url: string) => { w.__opened.push(String(url)); return null; }) as typeof window.open;
  });
}

// Una isla de Astro está hidratada cuando pierde el atributo "ssr".
export async function waitHydrated(inner: Locator) {
  await inner.scrollIntoViewIfNeeded();
  await expect(inner.locator('xpath=ancestor::astro-island[1]')).not.toHaveAttribute('ssr', /.*/);
}
