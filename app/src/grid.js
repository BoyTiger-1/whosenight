// One month as the family would write it: a felt pen line for each stay, with a
// lane for each home, so two homes on one night shows as two lines.
import { DAY, civil, dayOf, daysIn, weekday, WEEKDAYS, MONTHS, HOLIDAYS, stays, longDate } from '@night';
import { PENS } from './art/inks.js';
import { sticker, artFor, SHEET } from './art/stickers.js';
import { esc } from './util.js';

/** Time at each home, with a clash counted for every home that claims it. */
export function claims(plan, child) {
  const out = plan.model.homes.map(() => []); for (const s of plan.children[child].segments) { const who = s.home >= 0 ? [s.home] : s.home === -2 ? [...new Set(s.top.flatMap(t => (t.home < 0 ? [0, 1] : [t.home])))] : []; for (const h of who) { const l = out[h].at(-1); if (l && l.end === s.start) l.end = s.end; else out[h].push({ start: s.start, end: s.end }); } } return out;
}
/** The day a sticker goes on, for every stay of the big days. */
export function marks(plan) {
  const out = new Map(), put = (d, x) => out.set(d, [...(out.get(d) ?? []), x]), { model } = plan;
  for (const r of model.rules) if (r.ok && ['yearly', 'listed'].includes(r.kind)) {
    const id = artFor(r.name), on = HOLIDAYS[SHEET.find(s => s.id === id)?.on], seen = new Set();
    for (const s of stays(model, r)) { const w = s.whole; if (seen.has(w.from)) continue; seen.add(w.from); const a = Math.floor(w.from / DAY), b = Math.floor(w.to / DAY); let d = a; if (on) for (const y of [civil(a).y, civil(b).y]) { const h = on(y); if (h !== null && h >= a && h <= b) d = h; } if (d * DAY >= model.from && d * DAY < model.until) put(d, { id, name: r.name }); }
  }
  for (const c of model.children) if (c.born !== null) { const b = civil(c.born); for (let y = civil(model.from / DAY).y; y <= civil(model.until / DAY).y; y++) { const d = dayOf(y, b.m, Math.min(b.d, daysIn(y, b.m))); if (d * DAY >= model.from && d * DAY < model.until && !(out.get(d) ?? []).some(x => x.id === 'birthday')) put(d, { id: 'birthday', name: `${c.name}’s birthday` }); } }
  return out;
}
export function gridHTML(plan, { y, m, child = 0, day = null, sunday = true, live = true, today = null, mark = marks(plan), lines = claims(plan, child) }) {
  const { model } = plan, first = dayOf(y, m, 1), n = daysIn(y, m), lead = sunday ? (weekday(first) + 1) % 7 : weekday(first), weeks = Math.ceil((lead + n) / 7), from = model.from / DAY, until = model.until / DAY, L = model.homes.length, clash = plan.children[child].segments.filter(s => s.home < 0);
  const notes = new Map(); for (const x of model.notes) notes.set(x.day, [...(notes.get(x.day) ?? []), x.text]);
  const names = sunday ? [WEEKDAYS[6], ...WEEKDAYS.slice(0, 6)] : WEEKDAYS; let html = `<div class="wd" aria-hidden="true">${names.map(w => `<span>${w.slice(0, 3)}<i>${w.slice(3)}</i></span>`).join('')}</div>`, focus = day !== null && civil(day).m === m && civil(day).y === y ? day : Math.max(first, Math.min(from, first + n - 1));
  if (today !== null && focus === first && today > first && today < first + n) focus = today;
  for (let w = 0; w < weeks; w++) {
    const a = first - lead + w * 7, cells = [], bars = [];
    for (let i = 0; i < 7; i++) {
      const d = a + i, out = d < first || d >= first + n, off = d < from || d >= until; if (out) { cells.push('<div class="d out"></div>'); continue; }
      const bad = clash.find(s => s.start < (d + 1) * DAY && s.end > d * DAY), who = lines.map((l, h) => [h, l.filter(s => s.start < (d + 1) * DAY && s.end > d * DAY)]).filter(([, l]) => l.length).map(([h]) => model.homes[h]), art = mark.get(d) ?? [], text = notes.get(d) ?? [];
      const label = `${longDate(d)}${off ? ', outside the plan' : bad ? `, ${bad.home === -2 ? `two homes: ${who.join(' and ')}` : 'no home'}` : `, ${model.homes[plan.children[child].nights[d - from]]}`}${art.map(x => `, ${x.name}`).join('')}${text.length ? `. ${text.join('. ')}` : ''}`;
      const inner = `<b>${d - first + 1}</b>${art.length ? `<span class="art">${art.slice(0, 2).map(x => sticker(x.id)).join('')}</span>` : ''}${text.length ? `<span class="note">${esc(text.join(', '))}</span>` : ''}`, cls = `d${off ? ' off' : ''}${bad ? (bad.home === -2 ? ' two' : ' none') : ''}${d === day ? ' on' : ''}${d === today ? ' now' : ''}`;
      cells.push(live && !off ? `<button class="${cls}" data-d="${d}" tabindex="${d === focus ? 0 : -1}" aria-pressed="${d === day}" aria-label="${esc(label)}">${inner}</button>` : `<div class="${cls}">${inner}</div>`);
    }
    const lo = Math.max(a, first) * DAY, hi = Math.min(a + 7, first + n) * DAY;
    lines.forEach((l, h) => { for (const s of l) if (s.end > lo && s.start < hi) { const x = Math.max(s.start, lo), z = Math.min(s.end, hi), wide = (z - x) / DAY; bars.push(`<i class="bar${s.start < lo ? ' in' : ''}${s.end > hi ? ' go' : ''}" style="--x:${((x / DAY - a) / 7 * 100).toFixed(3)}%;--w:${(wide / 7 * 100).toFixed(3)}%;--h:${h};--c:${PENS[h]}" data-h="${h}">${wide >= .8 ? `<span>${esc(model.homes[h])}</span>` : ''}</i>`); } });
    html += `<div class="wk" style="--n:${L}">${cells.join('')}<div class="bars" aria-hidden="true">${bars.join('')}</div></div>`;
  }
  return html;
}
export const monthName = (y, m) => `${MONTHS[m - 1]} ${y}`;
