// The picture at the top of every month. One valley, two homes, a river and a
// bridge, cut like a lino print. The place never changes; the season does. At
// night the windows show where the child is, so a clash is two lit houses.
import { INKS, PENS, night as toNight, mix } from './inks.js';

const TAU = Math.PI * 2;
const seeded = s => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** One cut of the gouge: a sliver that is thick in the middle and sharp at both ends. */
function gouge(g, x, y, a, len, w, bend = 0) {
  const c = Math.cos(a), s = Math.sin(a), h = len / 2, x1 = x - c * h, y1 = y - s * h, x2 = x + c * h, y2 = y + s * h, nx = -s, ny = c;
  g.moveTo(x1, y1); g.quadraticCurveTo(x + nx * (bend + w), y + ny * (bend + w), x2, y2); g.quadraticCurveTo(x + nx * (bend - w), y + ny * (bend - w), x1, y1);
}
const cuts = (g, colour, draw, alpha = 1) => { g.fillStyle = colour; g.globalAlpha = alpha; g.beginPath(); draw(); g.fill(); g.globalAlpha = 1; };
const shape = (g, colour, pts) => { g.fillStyle = colour; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };

function ridgeOf(W, H, u) { const q = seeded(5), n = Math.max(6, Math.round(W / (105 * u) / 2) * 2), out = []; for (let i = 0; i <= n; i++) out.push([W * i / n, H * (.7 - (i % 2 ? .55 + .45 * q() : .4 * q()) * .36)]); return out; }

/** Where everything stands. Pages use it to put names and buttons on the houses. */
export function place(W, H, homes = 2, { low = .985, plain = false } = {}) {
  const u = Math.min(H / 400, W / 680), narrow = W < 620, xs = narrow ? [.19, .81] : [.15, .85], sp = narrow ? .3 : .235;
  const tall = narrow && H > W * 1.6, hump = (x, c) => Math.exp(-(Math.abs((x / W - c) / sp) ** 3)), hills = [x => H * (1.02 - (tall ? .25 : .36) * hump(x, xs[0])), x => H * (1.02 - (tall ? .27 : .4) * hump(x, xs[1]))];
  const at = xs.map((x, i) => ({ x: x * W, y: hills[i](x * W) + 4 * u, u: u * (narrow ? .92 : 1) }));
  const extra = [[narrow ? .46 : .38, narrow ? .69 : .735, .5], [.62, .725, .46], [.44, .7, .36], [.56, .7, .34]];
  for (let i = 2; i < homes; i++) { const [x, y, k] = extra[i - 2]; at.push({ x: x * W, y: y * H, u: u * k * 1.25 }); }
  return { u, hills, at, front: x => H * low - 20 * u + 9 * u * Math.sin(x / (W * .12)) + 7 * u * Math.sin(x / (W * .045) + 2), sun: plain ? { x: W * (narrow ? .89 : .13), y: H * (narrow ? .112 : .27), r: 34 * u } : { x: W * .5, y: H * (narrow ? .5 : .45), r: 48 * u }, ridge: ridgeOf(W, H, u) };
}
const HOUSES = [
  { w: 150, h: 128, win: [[-41, -40, 25, 25], [16, -40, 25, 25], [-11, -84, 22, 22]] },
  { w: 124, h: 160, win: [[-31, -46, 20, 26], [11, -46, 20, 26], [-31, -88, 20, 24], [11, -88, 20, 24], [-9, -126, 18, 18]] },
  { w: 110, h: 96, win: [[-32, -34, 22, 20], [10, -34, 22, 20]] },
];
export const houseOf = i => HOUSES[Math.min(i, 2)];

/** Draw the whole picture. `month` is 0 to 11. */
export function drawScene(g, W, H, { month = 0, dark = false, homes = 2, pens = PENS, plain = false, low } = {}) {
  const day = INKS[month], k = dark ? toNight(day) : day, P = place(W, H, homes, { low, plain }), { u } = P, r = seeded(41 + month * 7), snow = !!k.snow;
  const some = (a, b) => a + (b - a) * r();
  g.fillStyle = k.sky; g.fillRect(0, 0, W, H);
  // The sky is cut in rings round the sun or the moon.
  const S = P.sun, reach = Math.hypot(Math.max(S.x, W - S.x), H * .75), step = 11 * u;
  cuts(g, k.cut, () => {
    for (let q = S.r + 15 * u, i = 0; q < reach; q += step, i++) {
      const fade = 1 - (q / reach) ** 1.3; let a = r() * TAU; const end = a + TAU;
      while (a < end) { const len = some(22, 78) * u, x = S.x + Math.cos(a) * q, y = S.y + Math.sin(a) * q; if (y < H * .74 && x > -40 && x < W + 40 && r() < .3 + fade * .62) gouge(g, x, y, a + Math.PI / 2, len, some(1, 2.5) * u * (.5 + fade * .7), -len * len / (8 * q)); a += (len + some(3, 14) * u) / q; }
    }
  }, dark ? .8 : 1);
  if (dark) cuts(g, '#fff3cf', () => { for (let i = 0; i < W * H / (5200 * u * u) && i < 260; i++) { const x = r() * W, y = r() * H * .55, s = some(1, 3.4) * u; if (Math.hypot(x - S.x, y - S.y) < S.r * 1.6 || plain && Math.abs(x - W / 2) < W * .3) continue; gouge(g, x, y, 0, s * 3, s * .45); gouge(g, x, y, Math.PI / 2, s * 3, s * .45); } });
  if (!dark) { g.fillStyle = k.sun; g.beginPath(); g.arc(S.x, S.y, S.r, 0, TAU); g.fill(); }

  // Far mountains.
  const range = (pts, ink, cut, cap) => {
    shape(g, ink, [[-9, H], ...pts, [W + 9, H]]);
    cuts(g, cut, () => pts.forEach(([x, y], i) => { if (!(i % 2)) return; const [xr, yr] = pts[i + 1] ?? [W, H]; for (let t = .06; t < 1; t += 9 * u / Math.max(30, Math.hypot(xr - x, yr - y))) { const px = x + (xr - x) * t, py = y + (yr - y) * t, l = some(16, 56) * u * (1 - t * .5); gouge(g, px - l * .1, py + l * .5 + 4 * u, 1.25 + some(-.1, .1), l, some(1.2, 2.6) * u); } if (cap) for (let j = 0; j < 9; j++) gouge(g, x + some(-13, 13) * u, y + some(9, 34) * u, some(.9, 2.2), some(14, 30) * u, some(2, 4.4) * u); }));
  };
  range(P.ridge, k.far, k.farCut, true);

  // Middle hills with a tree line.
  const mid = x => H * (.69 - .055 * Math.sin(x / W * 7 + .6) - .03 * Math.sin(x / W * 17)), line = (f, from = -10, to = W + 10) => { const o = []; for (let x = from; x <= to; x += 12) o.push([x, f(x)]); return o; };
  cuts(g, k.pine, () => { for (let x = -10; x < W + 10; x += some(9, 22) * u) { if (Math.abs(x / W - .5) < .05) continue; const h = some(14, 34) * u, y = mid(x) + 4 * u; g.moveTo(x - h * .26, y); g.lineTo(x, y - h); g.lineTo(x + h * .26, y); } });
  shape(g, k.mid, [[-10, H], ...line(mid), [W + 10, H]]);
  cuts(g, k.midCut, () => { for (let row = 1; row < 15; row++) for (let x = 0; x < W; x += some(20, 60) * u) if (r() < .55) gouge(g, x, mid(x) + row * 9 * u, .12 * Math.cos(x / W * 7), some(14, 44) * u, some(1, 2.4) * u); });
  for (let i = 2; i < homes; i++) house(g, P.at[i], i, k, pens, snow, dark, day);

  // The river comes down the middle and gets wider.
  const riverX = t => W * .5 + Math.sin(t * 5.2) * W * .045 * (1 - t * .55), wide = t => (6 + 118 * t ** 1.7) * u, top = H * .7, ry = t => top + (H * 1.02 - top) * t, L = [], R = [];
  for (let t = 0; t <= 1.001; t += .04) { L.push([riverX(t) - wide(t), ry(t)]); R.unshift([riverX(t) + wide(t), ry(t)]); }

  // The two hills the homes stand on.
  P.hills.forEach((f, i) => {
    shape(g, k.hill, [[-10, H + 9], ...line(f), [W + 10, H + 9]].filter(([x]) => (i ? x > W * .42 : x < W * .58)).concat(i ? [] : [[W * .58, H + 9]]).concat(i ? [[W * .42, H + 9]] : []));
    cuts(g, k.hillCut, () => { for (let row = 0; row < 22; row++) for (let x = i ? W * .5 : 0; x < (i ? W : W * .5); x += some(16, 44) * u) { const y = f(x) + (7 + row * 9.5) * u, a = Math.atan((f(x + 4) - f(x - 4)) / 8); if (y < H && r() < .62) gouge(g, x, y, a, some(12, 40) * u, some(1, 2.7) * u); } });
  });
  shape(g, k.water, [...L, ...R]);
  cuts(g, k.waterCut, () => { for (let t = .04; t < 1; t += .028) for (let j = 0; j < 4; j++) { const w = wide(t); gouge(g, riverX(t) + some(-.8, .8) * w, ry(t), 0, some(.15, .6) * w, (1 + 1.6 * t) * u); } });

  // Paths from both doors to the bridge.
  const B = { t: .5 }; B.x = riverX(B.t); B.y = ry(B.t); B.w = wide(B.t) + 17 * u;
  const road = snow ? k.hillCut : mix(k.hillCut, dark ? '#8792d8' : '#ffffff', .55);
  P.at.slice(0, 2).forEach((h, i) => {
    const d = i ? -1 : 1, ex = B.x - d * B.w, ey = B.y - 1 * u, sx = h.x + d * 4 * u, sy = h.y - 2 * u, c1 = [sx + d * 30 * u, sy + 46 * u], c2 = [ex - d * W * .12, ey + 26 * u];
    const pt = t => { const m = 1 - t; return [m ** 3 * sx + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t ** 3 * ex, m ** 3 * sy + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t ** 3 * ey]; }, up = [], dn = [];
    for (let t = 0; t <= 1.001; t += .05) { const [x, y] = pt(t), w = (8 - 3 * t) * u; up.push([x, y - w * .7]); dn.unshift([x, y + w * .7]); } shape(g, road, [...up, ...dn]);
  });
  bridge(g, B, u, k, dark);

  // Trees in two loose groups by the houses.
  const spots = [[.02, 1.05], [.265, .92], [.31, .7], [.055, .8], [.35, .55], [.975, 1.05], [.735, .92], [.69, .72], [.945, .78], [.655, .52]];
  spots.forEach(([x, s], i) => { if (W < 620 && ![1, 3, 6, 8].includes(i)) return; const f = P.hills[x > .5 ? 1 : 0], X = x * W, base = f(X) + (i % 5 === 2 ? 14 : 6) * u; (i % 5 === 0 || i % 5 === 3 || (i % 5 === 2 && snow) ? pine : tree)(g, X, base, s * 108 * u, k, r, { snow, lights: k.lights && i === 1, apples: k.apples, u }); });
  P.at.slice(0, 2).forEach((h, i) => house(g, h, i, k, pens, snow, dark, day));
  if (k.bales) for (const [x, s] of [[.4, 1], [.445, .75], [.6, .85]]) bale(g, x * W, P.hills[x > .5 ? 1 : 0](x * W) + 15 * u, 17 * s * u, k);
  if (k.geese) cuts(g, k.ink, () => { for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, d = Math.ceil(i / 2), x = W * .3 + d * 19 * u * (s > 0 ? 1 : .8), y = H * .17 + s * d * 9 * u; gouge(g, x - 5 * u, y - 2 * u, .5, 12 * u, 1.6 * u, 1 * u); gouge(g, x + 5 * u, y - 2 * u, -.5, 12 * u, 1.6 * u, 1 * u); } });

  // The front slope is the paper of the month itself.
  if (!plain) { shape(g, day.paper, [[-10, H + 9], ...line(P.front), [W + 10, H + 9]]); if (k.bloom) bloom(g, k.bloom, W, H, P, r, dark ? k : day, day); }
  grain(g, W, H);
  return P;
}

function house(g, { x, y, u }, i, k, pens, snow, dark, day) {
  const H = HOUSES[Math.min(i, 2)], wall = dark ? mix(pens[i], '#11194a', .55) : pens[i], trim = dark ? '#6f7fc4' : '#fff', roof = dark ? '#0b1138' : day.ink, cut = mix(wall, dark ? '#6f7fc4' : '#ffffff', .28), X = v => x + v * u, Y = v => y + v * u;
  const rect = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(X(a), Y(b), w * u, h * u); }, poly = (c, ...p) => shape(g, c, p.map(([a, b]) => [X(a), Y(b)])), snowC = dark ? '#a9b8ea' : '#fff';
  if (i === 0) {
    rect(30, -126, 15, 40, roof); if (snow) rect(28, -130, 19, 6, snowC);
    poly(wall, [-58, 0], [-58, -58], [0, -112], [58, -58], [58, 0]);
    cuts(g, cut, () => { for (let v = -8; v > -100; v -= 9) { const half = v > -58 ? 56 : 56 - (-58 - v) * 1.07; for (let a = -half + 8; a < half - 6; a += 26) gouge(g, X(a + 6), Y(v), 0, 20 * u, 1 * u); } });
    poly(roof, [-76, -44], [0, -122], [0, -104], [-68, -38]); poly(roof, [76, -44], [0, -122], [0, -104], [68, -38]);
    if (snow) { poly(snowC, [-77, -46], [0, -126], [0, -114], [-72, -42]); poly(snowC, [77, -46], [0, -126], [0, -114], [72, -42]); }
    rect(-10, -34, 20, 34, roof); rect(-7, -31, 14, 31, trim); rect(3, -17, 3, 3, roof);
  } else if (i === 1) {
    rect(-44, -166, 14, 40, roof); if (snow) rect(-46, -170, 18, 6, snowC);
    rect(-42, -104, 84, 104, wall); poly(wall, [-42, -104], [-30, -138], [0, -156], [30, -138], [42, -104]); rect(42, -44, 32, 44, wall);
    cuts(g, cut, () => { for (let a = -36; a < 40; a += 9) for (let v = -8; v > -104; v -= 28) gouge(g, X(a), Y(v - 9), Math.PI / 2, 22 * u, 1 * u); });
    poly(roof, [-52, -98], [-36, -142], [0, -166], [0, -150], [-28, -132], [-41, -98]); poly(roof, [52, -98], [36, -142], [0, -166], [0, -150], [28, -132], [41, -98]); poly(roof, [38, -56], [80, -42], [80, -34], [38, -46]);
    if (snow) { poly(snowC, [-54, -100], [-38, -145], [0, -170], [0, -160], [-34, -137], [-48, -100]); poly(snowC, [54, -100], [38, -145], [0, -170], [0, -160], [34, -137], [48, -100]); poly(snowC, [38, -61], [82, -46], [82, -40], [38, -54]); }
    rect(50, -32, 17, 32, roof); rect(52, -30, 13, 30, trim); rect(61, -16, 2.6, 2.6, roof);
  } else {
    rect(-46, -48, 92, 48, wall); poly(roof, [-56, -44], [-36, -84], [36, -84], [56, -44]); if (snow) poly(snowC, [-58, -46], [-38, -88], [38, -88], [58, -46], [46, -50], [33, -78], [-33, -78], [-46, -50]);
    rect(-7, -30, 14, 30, trim);
  }
  for (const [a, b, w, h] of H.win) { rect(a - 3, b - 3, w + 6, h + 6, trim); rect(a, b, w, h, dark ? '#1a2358' : mix(day.sky, '#0e1a3a', .55)); rect(a + w / 2 - 1, b, 2, h, trim); rect(a, b + h / 2 - 1, w, 2, trim); }
}

/** Light in the windows of one house, drawn on its own layer so it can fade in. */
export function drawLight(g, { x, y, u }, i) {
  const list = houseOf(i).win, cy = y - houseOf(i).h * .45 * u, R = 200 * u, h = g.createRadialGradient(x, cy, 0, x, cy, R);
  h.addColorStop(0, 'rgba(255,203,84,.6)'); h.addColorStop(.35, 'rgba(255,170,60,.24)'); h.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = h; g.fillRect(x - R, cy - R, R * 2, R * 2);
  cuts(g, '#ffd873', () => { const n = 36; for (let j = 0; j < n; j++) { const a = j / n * TAU, d = (108 + (j % 3) * 17) * u; gouge(g, x + Math.cos(a) * d, cy + Math.sin(a) * d * .92, a, (22 + (j % 2) * 16) * u, 2.1 * u); } }, .9);
  for (const [a, b, w, k] of list) { g.fillStyle = '#ffd23f'; g.fillRect(x + a * u, y + b * u, w * u, k * u); g.fillStyle = '#fff6c4'; g.fillRect(x + (a + 2) * u, y + (b + 2) * u, (w - 4) * u, (k - 4) * .55 * u); g.fillStyle = '#7a3a10'; g.fillRect(x + (a + w / 2 - 1) * u, y + b * u, 2 * u, k * u); g.fillRect(x + a * u, y + (b + k / 2 - 1) * u, w * u, 2 * u); }
}

/** The moon as it stands on a given day, from the mean month of 29.53 days. */
export const moonAge = day => { const a = (day + .75 - 10962.76) % 29.530588; return a < 0 ? a + 29.530588 : a; };
export function drawMoon(g, { sun: { x, y, r }, ridge }, day) {
  const p = moonAge(day) / 29.530588, wax = p < .5, k = Math.cos(p * TAU);
  g.beginPath(); g.moveTo(-99, -99); ridge.forEach(([a, b]) => g.lineTo(a, b)); g.lineTo(ridge.at(-1)[0] + 99, -99); g.clip();   // the hills stay in front of it
  g.fillStyle = '#26337f'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = '#fff2c2'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !wax); g.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, wax ? k > 0 : k < 0); g.fill();
}

function pine(g, x, y, h, k, r, { snow, lights, u }) {
  g.fillStyle = k.ink; g.fillRect(x - h * .03, y - h * .14, h * .06, h * .16);
  const tiers = 4; for (let i = 0; i < tiers; i++) { const b = y - h * (.1 + i * .2), w = h * (.3 - i * .055), t = b - h * .34; shape(g, k.pine, [[x - w, b], [x - w * .45, b - h * .03], [x, t], [x + w * .45, b - h * .03], [x + w, b], [x + w * .3, b + h * .03], [x - w * .35, b + h * .02]]); }
  cuts(g, snow ? (k.dark ? '#a9b8ea' : '#ffffff') : k.pineCut, () => { for (let i = 0; i < tiers; i++) for (let j = -2; j <= 2; j++) { const b = y - h * (.12 + i * .2), w = h * (.3 - i * .055); gouge(g, x + j * w * .36, b - h * .05 - Math.abs(2 - Math.abs(j)) * h * .012, j * .42 + Math.PI / 2 * (j ? 0 : 1), h * (snow ? .12 : .1), h * (snow ? .02 : .011)); } });
  if (lights) { const c = ['#ffd23f', '#ff6a4d', '#fff']; for (let i = 0; i < 15; i++) { const t = i / 15, w = h * .26 * (1 - t); g.fillStyle = c[i % 3]; g.beginPath(); g.arc(x + Math.sin(i * 2.3) * w, y - h * (.14 + t * .72), 2.7 * u, 0, TAU); g.fill(); } cuts(g, '#ffd23f', () => { for (let a = 0; a < 5; a++) gouge(g, x, y - h * 1.07, a * Math.PI / 5, 17 * u, 2 * u); }); }
}
function tree(g, x, y, h, k, r, { snow, apples, u }) {
  const twig = (px, py, a, len, w, d) => { const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len; g.lineWidth = w; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo((px + ex) / 2 + (r() - .5) * len * .2, (py + ey) / 2, ex, ey); g.stroke(); if (d) for (const s of [-1, 1, ...(d > 2 ? [.15] : [])]) twig(ex, ey, a + s * (.35 + r() * .32), len * (.62 + r() * .14), w * .62, d - 1); };
  g.strokeStyle = k.ink; g.lineCap = 'round'; twig(x, y + 2 * u, -Math.PI / 2, h * .32, h * .055, k.leaf ? 2 : 4);
  if (!k.leaf) { if (snow) cuts(g, k.dark ? '#a9b8ea' : '#ffffff', () => { for (let i = 0; i < 8; i++) gouge(g, x + (r() - .5) * h * .5, y - h * (.45 + r() * .3), -.3 + r() * .6, h * .12, h * .013); }); return; }
  const cx = x, cy = y - h * .62, R = h * .37; g.fillStyle = k.leaf; g.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU, q = R * (1 + .075 * Math.sin(a * 9 + x) + .05 * Math.sin(a * 5)); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * .95); } g.fill();
  cuts(g, k.leafCut, () => { for (let q = R * .2; q < R * .95; q += h * .062) for (let a = r(); a < TAU; a += h * .13 / q) if (r() < .74 - .3 * Math.sin(a)) gouge(g, cx + Math.cos(a) * q, cy + Math.sin(a) * q * .95, a + Math.PI / 2, h * .085, h * .0125, -h * .008); });
  if (apples) for (let i = 0; i < 11; i++) { const a = r() * TAU, q = R * .82 * Math.sqrt(r()); g.fillStyle = k.dark ? '#5a1b3a' : '#cf2f24'; g.beginPath(); g.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, h * .033, 0, TAU); g.fill(); }
}
function bridge(g, B, u, k, dark) {
  const c = dark ? '#8d9ad8' : '#fffaf0', d = k.ink, w = B.w, top = t => B.y - 21 * u * Math.sin(Math.PI * t), at = t => B.x - w + 2 * w * t, a = [], b = [];
  for (let t = 0; t <= 1.001; t += .05) { a.push([at(t), top(t) - 4 * u]); b.unshift([at(t), top(t) + 9 * u]); } shape(g, c, [...a, ...b]);
  cuts(g, d, () => { for (let t = .06; t < 1; t += .075) gouge(g, at(t), top(t) + 3 * u, Math.PI / 2, 9 * u, 1 * u); }, .8);
  g.strokeStyle = c; g.lineWidth = 3 * u; g.beginPath(); for (let t = 0; t <= 1.001; t += .05) g.lineTo(at(t), top(t) - 20 * u); g.stroke(); g.lineWidth = 2.4 * u; g.beginPath(); for (let t = 0; t <= 1.001; t += .125) { g.moveTo(at(t), top(t)); g.lineTo(at(t), top(t) - 21 * u); } g.stroke();
}
function bale(g, x, y, s, k) { g.fillStyle = k.dark ? '#5d5a8a' : '#d98f1c'; g.beginPath(); g.arc(x, y - s * .8, s, 0, TAU); g.fill(); g.strokeStyle = k.hillCut; g.lineWidth = s * .12; g.beginPath(); for (let a = 0; a < 15; a += .2) g.lineTo(x + Math.cos(a) * a * s * .058, y - s * .8 + Math.sin(a) * a * s * .058); g.stroke(); }

// What grows along the top edge of the paper.
function bloom(g, kind, W, H, P, r, k, day) {
  const { u } = P, gap = { wheat: 8, grass: 9, pumpkin: 120, sunflower: 66 }[kind] ?? 25, stem = kind === 'wheat' ? '#b8780f' : kind === 'grass' ? '#6d6750' : '#2b6b3f', dim = c => (k.dark ? mix(c, '#141c55', .55) : c), flower = { snowdrop: ['#fff', '#7fae7c'], daffodil: ['#ffd62e', '#ef8a17'], tulip: ['#e23b57', '#ffb0bd'], daisy: ['#fff', '#ffc928'], poppy: ['#e0341f', '#3a0d10'], sunflower: ['#ffc21f', '#5b2b0a'], aster: ['#8a4fb5', '#ffd45a'] }[kind];
  for (let x = r() * gap * u; x < W; x += gap * u * (.55 + r() * .9)) {
    if (kind !== 'wheat' && kind !== 'pumpkin' && Math.abs(x / W - .5) < .1 && r() < .5) continue;
    const y = P.front(x) + 7 * u, h = (kind === 'sunflower' ? 58 : kind === 'wheat' ? 40 : 27) * u * (.7 + r() * .55), lean = (r() - .5) * .3, tx = x + lean * h, ty = y - h;
    if (kind === 'pumpkin') { const s = 15 * u * (.7 + r() * .6); for (const [d, c] of [[-.75, '#d4591a'], [.75, '#d4591a'], [-.38, '#ec7421'], [.38, '#ec7421'], [0, '#ff9234']]) { g.fillStyle = dim(c); g.beginPath(); g.ellipse(x + d * s, y - s * .55, s * .5, s * .78, 0, 0, TAU); g.fill(); } g.fillStyle = dim('#3f5a26'); g.fillRect(x - 2 * u, y - s * 1.7, 4 * u, s * .55); continue; }
    g.strokeStyle = dim(stem); g.lineWidth = (kind === 'sunflower' ? 3 : 1.8) * u; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .5, tx, ty); g.stroke();
    if (kind === 'grass') continue;
    if (kind === 'wheat') { cuts(g, dim('#d9930f'), () => { for (let j = 0; j < 5; j++) for (const s of [-1, 1]) gouge(g, tx + s * 2.4 * u, ty + j * 4.4 * u, -Math.PI / 2 + s * .5, 9 * u, 1.9 * u); }); continue; }
    cuts(g, dim(stem), () => { gouge(g, x + 5 * u, y - h * .32, -.8, 15 * u, 2.4 * u); gouge(g, x - 5 * u, y - h * .22, -2.3, 15 * u, 2.4 * u); });
    const [c, e] = flower.map(dim), s = (kind === 'sunflower' ? 13 : kind === 'daisy' || kind === 'aster' ? 6 : 6.5) * u;
    if (kind === 'tulip') { shape(g, c, [[tx - s * .8, ty - s], [tx - s * .4, ty - s * .5], [tx, ty - s * 1.3], [tx + s * .4, ty - s * .5], [tx + s * .8, ty - s], [tx + s * .7, ty + s * .5], [tx, ty + s], [tx - s * .7, ty + s * .5]]); cuts(g, e, () => gouge(g, tx - s * .2, ty, 1.5, s * 1.3, s * .12)); } else if (kind === 'snowdrop') cuts(g, k.dark ? '#c7cff2' : c, () => { for (const a of [-.5, 0, .5]) gouge(g, tx + 4 * u + a * 5 * u, ty + 5 * u, Math.PI / 2 - a * .6, 12 * u, 2.4 * u); }); else {
      const n = kind === 'poppy' ? 5 : kind === 'daffodil' ? 6 : 11; cuts(g, c, () => { for (let j = 0; j < n; j++) { const a = j / n * TAU; gouge(g, tx + Math.cos(a) * s * .75, ty + Math.sin(a) * s * .75, a, s * 1.5, s * (kind === 'poppy' ? .75 : .3)); } }); g.fillStyle = e; g.beginPath(); g.arc(tx, ty, s * (kind === 'sunflower' ? .6 : .36), 0, TAU); g.fill();
    }
  }
}

// Ink never covers paper perfectly.
let tile = null;
function grain(g, W, H) {
  if (!tile) { tile = document.createElement('canvas'); tile.width = tile.height = 256; const t = tile.getContext('2d'), d = t.createImageData(256, 256), r = seeded(9); for (let i = 0; i < d.data.length; i += 4) { const v = r(), w = v > .985; d.data[i] = d.data[i + 1] = d.data[i + 2] = w || v > .5 ? 255 : 0; d.data[i + 3] = w ? 95 : v * 20; } t.putImageData(d, 0, 0); }
  g.save(); g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
}
