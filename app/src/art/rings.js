// A childhood as the rings of a tree: one ring for each calendar year, New
// Year at the top, a colour for each home and a yellow notch for a clash.
import { civil, dayOf, isLeap } from '@night';
import { PENS, MARKER } from './inks.js';
const TAU = Math.PI * 2, seeded = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Slot 0 to 365. 29 February keeps its own place, so a date is one direction in every ring. */
export const slot = day => { const c = civil(day), k = day - dayOf(c.y, 1, 1); return !isLeap(c.y) && k > 58 ? k + 1 : k; };
export function rings(canvas, { onTurn }) {
  const g = canvas.getContext('2d'); let W = 0, X = 0, Y = 0, R = 0, r0 = 0, step = 0, data = null, y0 = 0, n = 0, hand = 0, grow = 1, base = null;
  const wob = (a, r) => r * (1 + .012 * Math.sin(a * 3 + 1) + .008 * Math.sin(a * 7) + .004 * Math.sin(a * 13 + 2)), ang = s => s / 366 * TAU - Math.PI / 2;
  const arc = (c, a, b, ra, rb) => { const q = Math.max(2, Math.ceil((b - a) / .035)); c.beginPath(); for (let i = 0; i <= q; i++) { const t = a + (b - a) * i / q, r = wob(t, rb); c.lineTo(X + Math.cos(t) * r, Y + Math.sin(t) * r); } for (let i = q; i >= 0; i--) { const t = a + (b - a) * i / q, r = wob(t, ra); c.lineTo(X + Math.cos(t) * r, Y + Math.sin(t) * r); } c.closePath(); c.fill(); };
  function paint() {
    base = document.createElement('canvas'); base.width = canvas.width; base.height = canvas.height; const c = base.getContext('2d'), r = seeded(3); c.scale(canvas.width / W, canvas.width / W);
    // Bark, cut with the gouge.
    c.fillStyle = '#4a2412'; c.beginPath(); for (let i = 0; i <= 300; i++) { const a = i / 300 * TAU, q = wob(a, R) * (1 + .012 * Math.sin(a * 41) + .01 * Math.sin(a * 67 + 1)); c.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } c.fill();
    c.fillStyle = '#a65f31'; for (let i = 0; i < 330; i++) { const a = r() * TAU, q = R * (.955 + r() * .032), l = .012 + r() * .03; arc(c, a, a + l, q, q + 1 + r() * 2.2); }
    c.fillStyle = '#ffe2b4'; arc(c, 0, TAU, 0, R * .945);
    for (let y = 0; y < n; y++) {
      const a = r0 + step * y, b = a + step - Math.max(1.6, step * .09), first = dayOf(y0 + y, 1, 1), last = dayOf(y0 + y + 1, 1, 1); let i = first;
      while (i < last) { const k = i - data.first, h = k < 0 || k >= data.nights.length ? -9 : data.nights[k]; let j = i + 1; while (j < last) { const q = j - data.first, z = q < 0 || q >= data.nights.length ? -9 : data.nights[q]; if (z !== h) break; j++; } const s = slot(i), e = slot(j - 1) + 1; if (h >= 0) { c.fillStyle = PENS[h]; arc(c, ang(s), ang(e) + .0012, a, b); } else if (h === -9) { c.fillStyle = '#f0c48e'; for (let t = ang(s); t < ang(e) - .02; t += .05 + r() * .07) arc(c, t, Math.min(ang(e), t + .03 + r() * .05), a + r() * step * .7, a + r() * step * .7 + 1.4); } i = j; }
      for (let k = 0; k < data.clash.length; k++) if (data.clash[k] && civil(data.first + k).y === y0 + y) { const s = slot(data.first + k), w = Math.max(.5 / 366 * TAU, 2.6 / a); c.fillStyle = data.clash[k] === 1 ? MARKER : '#1b2233'; arc(c, ang(s + .5) - w, ang(s + .5) + w, a - 1, b + 1.5); }
      // The knife leaves light nicks along each ring.
      c.fillStyle = '#ffe2b4'; c.globalAlpha = .5; for (let k = 0; k < 26; k++) { const t = r() * TAU, q = a + r() * (b - a); arc(c, t, t + .03 + r() * .06, q, q + .9); } c.globalAlpha = 1;
    }
    c.fillStyle = '#c98a4b'; for (let k = 0; k < 9; k++) { const t = k / 9 * TAU + .3; c.beginPath(); c.moveTo(X + Math.cos(t) * r0 * .1, Y + Math.sin(t) * r0 * .1); c.lineTo(X + Math.cos(t - .03) * r0 * .93, Y + Math.sin(t - .03) * r0 * .93); c.lineTo(X + Math.cos(t + .03) * r0 * .86, Y + Math.sin(t + .03) * r0 * .86); c.fill(); }
  }
  function draw() {
    if (!data || !W) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.save(); if (grow < 1) { g.beginPath(); g.arc(X * canvas.width / W, Y * canvas.width / W, Math.max(1, R * 1.1 * grow) * canvas.width / W, 0, TAU); g.clip(); } g.drawImage(base, 0, 0); g.restore(); g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
    const a = ang(hand + .5), c = Math.cos(a), s = Math.sin(a), px = -s, py = c; g.fillStyle = '#1b2233'; g.beginPath(); g.moveTo(X + px * 1.5, Y + py * 1.5); g.lineTo(X + c * R * 1.02 + px * 2.2, Y + s * R * 1.02 + py * 2.2); g.lineTo(X + c * R * 1.02 - px * 2.2, Y + s * R * 1.02 - py * 2.2); g.lineTo(X - px * 1.5, Y - py * 1.5); g.fill();
    g.fillStyle = '#fff'; g.strokeStyle = '#1b2233'; g.lineWidth = 4; g.beginPath(); g.arc(X + c * R * 1.0, Y + s * R * 1.0, 15, 0, TAU); g.fill(); g.stroke();
  }
  function layout() { const w = canvas.clientWidth; if (!w || !data) return; const d = Math.min(2, devicePixelRatio || 1); W = w; canvas.width = canvas.height = Math.round(w * d); X = Y = w / 2; R = w / 2 - 25; r0 = R * .15; step = (R * .935 - r0) / n; paint(); draw(); }
  const turn = e => { const b = canvas.getBoundingClientRect(), a = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) + Math.PI / 2; onTurn(Math.min(365, Math.floor(((a + TAU) % TAU) / TAU * 366))); }; let down = false;
  canvas.addEventListener('pointerdown', e => { const b = canvas.getBoundingClientRect(); if (Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) > b.width / 2) return; down = true; canvas.setPointerCapture(e.pointerId); turn(e); }); canvas.addEventListener('pointermove', e => { if (down) turn(e); }); for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { down = false; });
  const watch = new ResizeObserver(layout); watch.observe(canvas);
  return { set(d) { data = d; y0 = civil(d.first).y; n = civil(d.first + d.nights.length - 1).y - y0 + 1; layout(); }, turn(s) { hand = s; draw(); }, grow(quick) { if (quick) return; const t0 = performance.now(), f = t => { grow = Math.min(1, (t - t0) / 1100); grow = 1 - (1 - grow) ** 3; draw(); if (grow < 1 && canvas.isConnected) requestAnimationFrame(f); }; grow = .01; requestAnimationFrame(f); }, stop() { watch.disconnect(); } };
}
