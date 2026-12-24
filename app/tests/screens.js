// Writes the pictures in docs/ from the built app. Run: npm run build && npm run screens
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { serve, chrome } from './serve.js';
const site = await serve(), b = await chromium.launch({ executablePath: chrome() }), docs = fileURLToPath(new URL('../../docs/', import.meta.url));
const settle = async p => { await p.goto(`${site.url}#/sort`); await p.getByRole('button', { name: 'Big days always come first' }).click(); await p.waitForTimeout(500); };
const names = async p => { await p.getByLabel('Your child').fill('Zoe'); await p.getByLabel('One home').fill('Kim'); await p.getByLabel('The other home').fill('Lee'); };
// name, address, what to do first
const shots = [
  ['01-month', ''], ['02-sort-out', 'sort'], ['03-one-home', 'sort', p => p.getByRole('button', { name: 'Big days always come first' }).click()], ['04-years', 'years', null, settle],
  ['05-swap', 'swap', async p => { await p.getByLabel('Why?').fill('Grandma is visiting'); await p.locator('#give').check(); }, settle], ['06-big-days', 'days', null, settle], ['07-print', 'take', null, settle],
  ['08-start', 'start', async p => { await names(p); await p.getByRole('button', { name: 'Now your ordinary weeks' }).click(); await p.locator('label.week', { hasText: 'A week each' }).click(); }], ['09-back', 'plan'], ['10-lessons', 'learn?n=5'], ['11-court-forms', 'forms'], ['12-compare', 'compare'], ['13-language', 'reference'],
];
for (const [w, h, tag] of [[1440, 900, ''], [1200, 750, '-1200'], [390, 844, '-phone']]) for (const [name, route, act, first] of shots) {
  if (tag === '-1200' && !process.env.ALL) continue; const p = await b.newPage({ viewport: { width: w, height: h } }); if (first) { await first(p); await p.waitForTimeout(3600); } await p.goto(`${site.url}#/${route}`); await p.waitForSelector(`main[data-ready=${route.split('?')[0] || 'month'}]`); await p.evaluate(() => document.fonts.ready); if (act) await act(p); await p.waitForTimeout(name.startsWith('03') ? 4200 : 1500);
  await p.screenshot({ path: `${process.env.OUT ?? docs}${name}${tag}.png` }); await p.close();
}
await b.close(); site.close(); console.log('done');
