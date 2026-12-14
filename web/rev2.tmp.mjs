import { chromium } from '@playwright/test';
import fs from 'node:fs';
const OUT = 'C:/Users/Morel/AppData/Local/Temp/claude/c39cc2b3de7df82f/21005513-ccbf-4020-8609-e5b313ffa770/scratchpad/rev/';
const B = 'http://127.0.0.1:4403';
const browser = await chromium.launch();
const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
await c.addInitScript(() => { try { localStorage.setItem('unicum:cookies','no'); sessionStorage.setItem('unicum:seen','1'); } catch {} });
await c.route(/googletagmanager|google-analytics/, r => r.abort());
let all = '';
for (const path of ['/', '/destacados', '/personalizado', '/nosotros', '/preguntas-frecuentes', '/no-existe']) {
  const p = await c.newPage();
  const res = await p.goto(B + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelectorAll('details').forEach(d => { d.removeAttribute('name'); d.open = true; }));
  
  await p.waitForTimeout(500);
  const info = await p.evaluate(() => {
    const txt = document.body.innerText;
    const arrows = (document.documentElement.outerHTML.match(/[→←↑↓↗↘➜➔➝»›⟶⇢⇨▶▸]/g) || []);
    const arrowEls = [...document.querySelectorAll('[class*="arrow" i],[class*="chevron" i],[class*="caret" i]')].map(e => e.tagName + '.' + e.className.toString().slice(0,60));
    const labels = [...document.querySelectorAll('[aria-label],img[alt],[title]')].map(e => (e.getAttribute('aria-label')||e.getAttribute('alt')||e.getAttribute('title'))).filter(Boolean);
    return { title: document.title, desc: document.querySelector('meta[name=description]')?.content, txt, arrows, arrowEls, labels: [...new Set(labels)] };
  });
  all += `\n\n=========== ${path} (${res.status()}) title: ${info.title}\nDESC: ${info.desc}\nARROWS: ${info.arrows.join(' ')}\nARROW-ELS: ${info.arrowEls.join(' | ')}\nLABELS: ${info.labels.join(' | ')}\n---\n${info.txt}`;
  await p.close();
}
fs.writeFileSync(OUT + 'copy.txt', all);
await browser.close();
