// Writes docs/<page>-<width>.png from the built app.
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { serve, chrome } from './serve.js';
const site = await serve(), b = await chromium.launch({ executablePath: chrome() }), docs = fileURLToPath(new URL('../../docs/', import.meta.url));
const pages = [['home', ''], ['start', 'start'], ['editor', 'plan'], ['numbers', 'plan?example=rivera&view=numbers'], ['inside', 'plan?example=rivera&view=inside'], ['lesson', 'learn?n=5'], ['plans', 'plans'], ['forms', 'forms'], ['compare', 'compare'], ['reference', 'reference']];
for (const [w, h] of [[1440, 900], [390, 844]]) for (const [name, route] of pages) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); await p.goto(`${site.url}#/${route}`); await p.waitForSelector('main[data-ready]'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
  if (w < 800 && /view=/.test(route)) await p.evaluate(() => document.querySelector('.screen').scrollIntoView());
  await p.screenshot({ path: `${docs}${name}-${w}.png` }); await p.close();
}
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(`${site.url}#/`); await p.waitForSelector('main[data-ready]'); await p.getByRole('button', { name: /Holidays beat/ }).click(); await p.waitForTimeout(1600); await p.screenshot({ path: `${docs}home-fixed-1440.png` });
await b.close(); site.close(); console.log('done');
