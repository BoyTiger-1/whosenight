// node tests/shot.js <route> <width> <height> <out.png> [full]
import { chromium } from 'playwright-core';
const [, , route = '', w = 1440, h = 900, out = 'shot.png', full] = process.argv, b = await chromium.launch({ executablePath: process.env.CHROME }), p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
await p.goto(`${process.env.URL || 'http://localhost:5117/'}#/${route}`); await p.waitForSelector('main[data-ready]', { timeout: 20000 }); await p.waitForTimeout(700); if (process.env.DO) { await p.evaluate(process.env.DO); await p.waitForTimeout(1400); }
await p.screenshot({ path: out, fullPage: !!full }); console.log(await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight].join())); await b.close();
