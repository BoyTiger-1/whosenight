// A live copy of the month's picture: day and night prints on top of each
// other, a moon, one layer of light for each home, and falling weather.
import { drawScene, drawLight, drawMoon, place } from './art/scene.js';
import { INKS } from './art/inks.js';
import { calm } from './util.js';

const cache = new Map();
export function print(W, H, o) {
  const dpr = Math.min(2, devicePixelRatio || 1), key = [W, H, dpr, o.month, o.dark, o.homes, o.plain, o.low].join(); let c = cache.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); drawScene(g, W, H, o); cache.set(key, c); if (cache.size > 8) cache.delete(cache.keys().next().value); } return c;
}
export function picture(el, { homes = 2, plain = false, low, weather = true, moonAt = null } = {}) {
  el.classList.add('pic'); el.insertAdjacentHTML('afterbegin', '<div class="art" aria-hidden="true"></div>'); const box = el.firstElementChild, layer = c => { const x = document.createElement('canvas'); x.className = c; box.append(x); return x; };
  const day = layer('day'), dark = layer('night'), moon = layer('moon'), lights = Array.from({ length: homes }, () => layer('light')), air = layer('air'); let W = 0, H = 0, month = 0, state = { dark: false, lit: [], date: null }, dead = false, frame = 0, bits = [], P = null;
  const fit = c => { const dpr = Math.min(2, devicePixelRatio || 1); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return g; };
  const copy = (c, o) => { const s = print(W, H, { month, homes, plain, low, ...o }); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); };
  function paint() {
    if (dead || !W || !H) return; P = place(W, H, homes, { low, plain }); copy(day, { dark: false }); dark.width = 0; if (state.dark) copy(dark, { dark: true }); else (window.requestIdleCallback ?? setTimeout)(() => { if (!dead && W && !dark.width) copy(dark, { dark: true }); });
    lights.forEach((c, i) => drawLight(fit(c), P.at[i], i)); sky(); weatherStart(); el.dispatchEvent(new CustomEvent('placed', { detail: P }));
  }
  function sky() { const g = fit(moon); const sun = P && (moonAt ? moonAt() : P.sun); if (state.date !== null && sun) drawMoon(g, { ...P, sun }, state.date); }
  // Snow, rain, petals or leaves. It stops for people who prefer less motion.
  function weatherStart() {
    cancelAnimationFrame(frame); const kind = INKS[month].fall, g = fit(air); if (!weather || !kind || calm()) return; const n = Math.round(Math.min(70, W / 18) * (kind === 'rain' ? 1.3 : kind === 'snow' ? 1.2 : .4)); bits = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, s: .5 + Math.random(), a: Math.random() * 6 })); let last = 0;
    const colour = { snow: ['#fff'], rain: ['#e8f6f4'], petal: ['#ffd6e2', '#f387ab'], leaf: [INKS[month].leaf ?? '#a8481f', INKS[month].leafCut ?? '#d98b3a'], seed: ['#fff'] }[kind];
    const step = t => {
      frame = requestAnimationFrame(step); if (document.hidden || t - last < 30) return; const dt = Math.min(60, t - last) / 16; last = t; g.clearRect(0, 0, W, H);
      bits.forEach((b, i) => { b.a += .02 * dt; if (kind === 'rain') { b.y += 5.5 * b.s * dt; b.x -= 1.1 * dt; } else { b.y += (kind === 'seed' ? .25 : .6) * b.s * dt; b.x += (Math.sin(b.a) * .5 + (kind === 'snow' ? -.1 : .5)) * dt; } if (b.y > H) { b.y = -8; b.x = Math.random() * W; } if (b.x < -9) b.x = W + 8; if (b.x > W + 9) b.x = -8;
        g.fillStyle = colour[i % colour.length]; g.globalAlpha = .9; g.beginPath(); if (kind === 'snow' || kind === 'seed') g.arc(b.x, b.y, (kind === 'seed' ? 1.4 : 2.1) * b.s, 0, 7); else if (kind === 'rain') { g.moveTo(b.x, b.y); g.lineTo(b.x + 2.4, b.y - 12 * b.s); g.lineTo(b.x + 3.6, b.y - 12 * b.s); } else g.ellipse(b.x, b.y, 4.6 * b.s, 2 * b.s, b.a * 1.7, 0, 7); g.fill(); });
    }; frame = requestAnimationFrame(step);
  }
  function show() { el.classList.toggle('dark', state.dark); lights.forEach((c, i) => c.classList.toggle('lit', state.dark && state.lit.includes(i))); }
  const watch = new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width), h = Math.round(e.contentRect.height); if (w !== W || h !== H) { W = w; H = h; paint(); } }); W = el.clientWidth; H = el.clientHeight; 
  return {
    set(m, next = {}) { const fresh = m !== month || !P, moved = next.date !== undefined && next.date !== state.date; month = m; state = { ...state, ...next }; if (fresh) { paint(); watch.observe(el); } else { if (moved) sky(); if (state.dark && !dark.width) copy(dark, { dark: true }); } show(); },
    get place() { return P; }, stop() { dead = true; cancelAnimationFrame(frame); watch.disconnect(); },
  };
}
/** Names on the two hills, in each home's own hand. */
export function namePlates(el, homes, render = (h, i) => h) {
  const box = document.createElement('div'); box.className = 'plates'; el.append(box); homes.forEach((h, i) => { const d = document.createElement('div'); d.className = `plate hand${i % 2}`; d.dataset.h = i; d.innerHTML = render(h, i); box.append(d); });
  const put = P => { [...box.children].forEach((d, i) => { const a = P.at[i]; if (!a) return; const small = i > 1; d.style.left = `${a.x + (small ? 0 : 0)}px`; d.style.top = `${a.y + (small ? 2 : 10) * a.u}px`; }); }; el.addEventListener('placed', e => put(e.detail)); return { put, box };
}
