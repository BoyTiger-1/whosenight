// The weave: every night of the plan as one thread, a row per year. It is the
// picture on the home page, the map in the editor and the swatch in the list.
import { civil, dayOf, longDate, longMoment, stateAt, ruleName, DAY, SHORT_MONTHS, isLeap } from '@night';
import { COLOURS, TWO, calm, homeName, esc } from './util.js';

/** Nights plus the days on which two homes claim the child for any part of the day. */
export function threads(plan, child = 0) {
  const { model } = plan, first = model.from / DAY, nights = plan.children[child].nights, clash = new Uint8Array(nights.length);
  for (const s of plan.children[child].segments) if (s.home < 0) for (let d = Math.floor(s.start / DAY); d <= Math.floor((s.end - 1) / DAY); d++) clash[d - first] = s.home === -2 ? 1 : 2;
  return { first, nights, clash, colours: COLOURS };
}
export function describe(plan, child, day) {
  const { model } = plan, seg = plan.children[child].segments.find(s => s.home < 0 && s.start < (day + 1) * DAY && s.end > day * DAY), t = seg ? Math.max(seg.start, day * DAY) : (day + 1) * DAY - 1, s = stateAt(model, child, t);
  if (s.home === -2) return `${longMoment(t)}. Two homes: ${s.top.map(a => `${model.rules[a.rule].name} says ${a.home < 0 ? 'the other home' : model.homes[a.home]}`).join(', ')}.`;
  if (s.home === -1) return `${longMoment(t)}. No rule says where the child is.`;
  const lost = [...new Set(s.active.filter(a => a.home !== s.home && a.rule !== s.by).map(a => ruleName(model, a.rule)))];
  return `${longDate(day)}. ${homeName(model, s.home)}, by ${ruleName(model, s.by).replace(/"/g, '')}${lost.length ? `, which beats ${lost.join(' and ')}` : ''}.`;
}

export function weave(el, { labels = true, gap = 2, years = null, onPick = null, onHover = null, tall = false, slits = 5 } = {}) {
  const canvas = document.createElement('canvas'); el.append(canvas); canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d'); let data = null, before = null, began = 0, frame = 0, W = 0, H = 0, picked = null, dead = false, L = null;
  const paper = () => getComputedStyle(el).getPropertyValue('--paper').trim() || '#fff';
  function layout() {
    const r = { width: el.clientWidth, height: el.clientHeight }, ratio = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; g.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!data) return; const a = civil(data.first).y, b = Math.min(civil(data.first + data.nights.length - 1).y, years ? a + years - 1 : 9999), rows = b - a + 1, down = tall && W < 640;
    const x0 = labels && !down ? 46 : 0, y0 = labels ? (down ? 22 : 24) : 0; L = down ? { down, a, rows, x0, y0, day: (H - y0) / 366, row: (W - x0) / rows } : { down, a, rows, x0, y0, day: (W - x0) / 366, row: (H - y0) / rows };
  }
  // A leap day keeps its own column, so 1 March lines up in every row.
  const column = (y, day) => { const c = day - dayOf(y, 1, 1); return !isLeap(y) && c > 58 ? c + 1 : c; };
  const place = day => { const y = civil(day).y, c = column(y, day), k = y - L.a; return L.down ? [L.x0 + k * L.row, L.y0 + c * L.day, L.row - gap, L.day] : [L.x0 + c * L.day, L.y0 + k * L.row, L.day, L.row - gap]; };
  const colour = (d, i) => (d.nights[i] >= 0 ? d.colours[d.nights[i]] : null);
  function runs(d, from, to, paint) { let i = from; while (i < to) { const c = colour(d, i), y = civil(d.first + i).y; let j = i + 1; const stop = Math.min(to, dayOf(y + 1, 1, 1) - d.first, i <= dayOf(y, 2, 28) - d.first && !isLeap(y) ? dayOf(y, 3, 1) - d.first : 1e9); while (j < stop && colour(d, j) === c) j++; paint(i, j, c); i = j; } }
  function bar(i, j, c, part = 1, d = data) { const y = civil(d.first + i).y - L.a; if (!c || y < 0 || y >= L.rows) return; const [x, yy, w, h] = place(d.first + i), last = civil(d.first + j - 1), k = j - i + (last.m === 2 && last.d === 28 && !isLeap(last.y) ? 1 : 0); g.fillStyle = c; if (L.down) g.fillRect(x + w * (1 - part), yy, w * part, h * k + .4); else g.fillRect(x, yy + h * (1 - part), w * k + .4, h * part); }
  function draw(now) {
    frame = 0; if (dead || !data || !L) return; g.clearRect(0, 0, W, H); const t = before ? (now - began) / 900 : 1;
    runs(data, 0, data.nights.length, (i, j, c) => bar(i, j, c));
    if (t < 1 && before) for (let i = 0; i < before.nights.length; i++) { const k = before.first + i - data.first; if (k < 0 || k >= data.nights.length || (before.nights[i] === data.nights[k] && !before.clash[i] === !data.clash[k])) continue; const c = civil(before.first + i), late = (column(c.y, before.first + i) / 366) * .55, p = Math.min(1, Math.max(0, (t - late) / .45)), left = (1 - p) ** 3; if (left > 0) bar(k, k + 1, before.clash[i] ? TWO : colour(before, i), left); }
    for (let i = 0; i < data.nights.length; i++) if (data.clash[i]) {
      const y = civil(data.first + i).y - L.a; if (y >= L.rows) continue; const [x, yy, w, h] = place(data.first + i), grow = Math.min(1, t * 1.6);
      if (data.clash[i] === 2) { g.fillStyle = '#08261b'; if (L.down) g.fillRect(x + w / 2 - 1, yy, 2, h); else g.fillRect(x, yy + h / 2 - 1, w, 2); continue; }
      g.fillStyle = TWO; if (L.down) g.fillRect(x - 1, yy - (slits - h) / 2, (w + 2) * grow, Math.max(h, slits)); else g.fillRect(x - Math.max(0, slits - w) / 2, yy - 1, Math.max(w, slits), (h + 2) * grow);
    }
    if (labels) {
      g.fillStyle = getComputedStyle(el).color; g.font = '14px "Onest Variable", sans-serif'; g.textBaseline = 'middle';
      if (L.down) { const every = L.row < 34 ? 2 : 1; for (let k = 0; k < L.rows; k += every) g.fillText(L.row > 38 ? L.a + k : `’${String(L.a + k).slice(2)}`, L.x0 + k * L.row, 9); } else {
        const every = L.row < 16 ? 2 : 1; for (let k = 0; k < L.rows; k += every) g.fillText(L.a + k, 0, L.y0 + k * L.row + (L.row - gap) / 2 + 1);
        const step = (W - L.x0) / 12 < 30 ? 3 : 1; for (let m = 0; m < 12; m += step) g.fillText(SHORT_MONTHS[m], L.x0 + column(2028, dayOf(2028, m + 1, 1)) * L.day, 9);
      }
    }
    if (picked !== null && civil(picked).y - L.a < L.rows) { const [x, y, w, h] = place(picked); g.strokeStyle = '#08261b'; g.lineWidth = 2; g.fillStyle = '#fff'; const pad = 4, X = x + w / 2, Y = y + h / 2, ww = Math.max(w, 5) + pad, hh = Math.max(h, 5) + pad; g.strokeRect(X - ww / 2, Y - hh / 2, ww, hh); g.strokeStyle = '#fff'; g.strokeRect(X - ww / 2 - 2, Y - hh / 2 - 2, ww + 4, hh + 4); }
    if (t < 1) ask(); else before = null;
  }
  const ask = () => { frame ||= requestAnimationFrame(draw); };
  const at = e => { if (!L || !data) return null; const r = canvas.getBoundingClientRect(), x = e.clientX - r.left - L.x0, y = e.clientY - r.top - L.y0, k = Math.floor((L.down ? x : y) / L.row), c = Math.floor((L.down ? y : x) / L.day); if (k < 0 || k >= L.rows || c < 0 || c > 365) return null; const yy = L.a + k, day = dayOf(yy, 1, 1) + (isLeap(yy) || c < 60 ? c : c - 1); return day >= data.first && day < data.first + data.nights.length ? day : null; };
  if (onHover) { canvas.addEventListener('pointermove', e => { const d = at(e); onHover(d, e); }); canvas.addEventListener('pointerleave', () => onHover(null)); }
  if (onPick) { canvas.style.cursor = 'crosshair'; canvas.addEventListener('click', e => { const d = at(e); if (d !== null) onPick(d); }); }
  const watch = new ResizeObserver(() => { layout(); ask(); }); watch.observe(el); document.fonts?.ready.then(ask);
  return { set(next, animate = true) { before = animate && data && !calm() ? data : null; data = next; began = performance.now(); layout(); if (before) ask(); else draw(began); }, pick(day) { picked = day; ask(); }, get data() { return data; }, stop() { dead = true; watch.disconnect(); cancelAnimationFrame(frame); }, paper, canvas };
}
/** A slider over the nights, so the picture can be read with a keyboard. */
export function nightSlider(plan, label = 'Pick a night') { const c = plan.children[0].nights.length; return `<label class="slide"><span>${esc(label)}</span><input type="range" min="0" max="${c - 1}" step="1"></label>`; }

const RULE_H = 34;
/** Lanes: what each rule says around one night, strongest first, and the result on top. */
export function lanes(plan, child, day, allStays, days = 15) {
  const { model } = plan, from = Math.max(model.from, (day - (days >> 1)) * DAY), to = Math.min(model.until, from + days * DAY), pc = t => `${(((Math.min(to, Math.max(from, t)) - from) / (to - from)) * 100).toFixed(3)}%`, wide = (a, b) => `${(((Math.min(to, b) - Math.max(from, a)) / (to - from)) * 100).toFixed(3)}%`;
  const box = (a, b, h, title, faded) => `<i class="bar${faded ? ' lost' : ''}" style="left:${pc(a)};width:${wide(a, b)};${h >= 0 ? `background-color:${COLOURS[h]}` : h === -2 ? `background:${TWO}` : 'background:#08261b'}" title="${esc(title)}"></i>`;
  const segs = plan.children[child].segments.filter(s => s.end > from && s.start < to), rows = [];
  rows.push(`<div class="lane sum"><b>Result</b><div>${segs.map(s => box(s.start, s.end, s.home, `${longMoment(s.start)} to ${longMoment(s.end)}: ${homeName(model, s.home)}`)).join('')}</div></div>`);
  const order = plan.order ?? model.rules; for (const r of order) {
    if (!r.ok || (r.children && !r.children.includes(child))) continue; const st = allStays[r.index].filter(s => s.end > from && s.start < to); if (!st.length) continue;
    rows.push(`<div class="lane"><b>${esc(r.name)}</b><div>${st.flatMap(s => { const cut = segs.filter(x => x.end > s.start && x.start < s.end); return cut.map(x => { const wins = x.home === -2 ? x.top.some(a => a.rule === r.index) : x.by === r.index, a = Math.max(x.start, s.start), b = Math.min(x.end, s.end), h = s.home >= 0 ? s.home : x.home >= 0 && wins ? x.home : -1; return box(a, b, h, `${r.name}: ${longMoment(a)} to ${longMoment(b)}${wins ? '' : '. Another rule decides'}`, !wins); }); }).join('')}</div></div>`);
  }
  if (model.usually >= 0) rows.push(`<div class="lane"><b>usually</b><div>${segs.map(s => box(s.start, s.end, model.usually, 'When no rule applies', s.by !== -1)).join('')}</div></div>`);
  const ticks = []; for (let d = Math.ceil(from / DAY); d < to / DAY; d++) ticks.push(`<span style="left:${pc(d * DAY)}"${d === day ? ' class="on"' : ''}>${civil(d).d}</span>`);
  return `<div class="lanes" style="--h:${RULE_H}px">${rows.join('')}<div class="lane ticks"><b>${SHORT_MONTHS[civil(day).m - 1]} ${civil(day).y}</b><div>${ticks.join('')}</div></div></div>`;
}
