import { test, expect } from '@playwright/test';
import { prepare } from './helpers';

// Si un script scrollea al cargar, Chrome deja de medir el LCP (Lighthouse falla con NO_LCP).
test('Trabajos (inicio) reporta Largest Contentful Paint', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await page.waitForTimeout(1500);
  const count = await page.evaluate(() => new Promise<number>((resolve) => {
    let n = 0;
    new PerformanceObserver((list) => { n += list.getEntries().length; })
      .observe({ type: 'largest-contentful-paint', buffered: true });
    setTimeout(() => resolve(n), 300);
  }));
  expect(count).toBeGreaterThan(0);
});
