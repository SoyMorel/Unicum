import { expect, type Locator, type Page } from '@playwright/test';

// Saltea el preloader y captura window.open (el link de WhatsApp) en window.__opened.
export async function prepare(page: Page) {
  // Las pruebas no le mandan visitas falsas al Google Analytics real.
  await page.route(/googletagmanager\.com|google-analytics\.com/, (route) => route.abort());
  await page.addInitScript(() => {
    try { sessionStorage.setItem('unicum:seen', '1'); } catch { /* */ }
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
