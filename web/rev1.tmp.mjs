import { chromium, devices } from '@playwright/test';
const OUT = 'C:/Users/Morel/AppData/Local/Temp/claude/c39cc2b3de7df82f/21005513-ccbf-4020-8609-e5b313ffa770/scratchpad/rev/';
const B = 'http://127.0.0.1:4403';
const browser = await chromium.launch();
async function ctx(opts) {
  const c = await browser.newContext(opts);
  await c.addInitScript(() => { try { localStorage.setItem('unicum:cookies','no'); sessionStorage.setItem('unicum:seen','1'); } catch {} });
  await c.route(/googletagmanager|google-analytics/, r => r.abort());
  return c;
}
const runs = [
  ['pixel', devices['Pixel 7'], 'touch', 3800],
  ['se', devices['iPhone SE'], 'touch', 3800],
  ['desk', { viewport: { width: 1440, height: 900 } }, 'wheel', 2600],
];
for (const [name, dev, mode, wait] of runs) {
  const c = await ctx(dev); const p = await c.newPage();
  await p.goto(B + '/personalizado', { waitUntil: 'networkidle' });
  await p.waitForTimeout(3000);
  await p.screenshot({ path: OUT + `${name}-0.png` });
  for (let i = 1; i <= 5; i++) {
    if (mode === 'touch') {
      await p.evaluate(() => {
        const mk = (type, y) => { const t = new Touch({ identifier: 1, target: document.body, clientX: 200, clientY: y });
          window.dispatchEvent(new TouchEvent(type, { touches: type==='touchend'?[]:[t], changedTouches:[t], bubbles:true, cancelable:true })); };
        mk('touchstart', 500); mk('touchmove', 460); mk('touchend', 460);
      });
    } else { await p.mouse.move(700, 450); await p.mouse.wheel(0, 60); }
    await p.waitForTimeout(wait);
    const st = await p.evaluate(() => document.querySelector('[data-story]')?.dataset.step + ' y=' + scrollY);
    console.log(name, i, st);
    await p.screenshot({ path: OUT + `${name}-${i}.png` });
  }
  await c.close();
}
await browser.close();
