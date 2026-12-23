// What a plan means. Two routes to the same answer:
//   stateAt()   the interpreter: asks every rule "do you cover this minute?"
//   timeline()  the compiler's sweep: lists every stay, sorts the edges, and
//               walks through them once.
// The fuzz tests run both, and the generated JavaScript, on random plans.
import { DAY, WEEK, civil, dayOf, mod, nthWeekday, weekday } from './calendar.js';
import { OTHER } from './resolve.js';

export const NONE = -1, CONFLICT = -2;

/** Where "A then B" changes hands: after half the nights, at the usual time. */
export function halfway(start, end, exchange) {
  const first = Math.floor(start / DAY), nights = Math.floor(end / DAY) - first, mid = (first + Math.ceil(nights / 2)) * DAY + exchange;
  return mid > start && mid < end ? mid : start + Math.floor((end - start) / 2);
}
function homeFor(model, rule, year, start, end, t) {
  if (rule.turns.other) return OTHER;
  const homes = mod(year, 2) ? rule.turns.odd : rule.turns.even; if (!homes) return null;
  return homes.length === 1 || t < halfway(start, end, model.exchange) ? homes[0] : homes[1];
}
const yearOf = t => civil(Math.floor(t / DAY)).y;

/** "during" and "outside" go by the minute the stay starts. */
const inSeason = (rule, s) => !rule.season || rule.season.list.some(e => s >= e.start && s < e.end) === rule.season.inside;

/** The homes a rule asks for at minute t. Empty if it says nothing; two only if its own stays collide. */
export function covers(model, rule, t) {
  const at = (s, e, y = yearOf(s)) => { const h = t >= s && t < e && inSeason(rule, s) ? homeFor(model, rule, y, s, e, t) : null; return h === null ? [] : [h]; };
  switch (rule.kind) {
    case 'weekly': { const into = mod(t - rule.anchor, rule.weeks * WEEK); return at(t - into, t - into + rule.span.length); }
    case 'rotate': { const into = mod(t - rule.anchor, rule.cycle), step = rule.steps.find(s => into < s.end); return inSeason(rule, t - into + step.start) ? [step.home] : []; }
    case 'monthly': {
      const c = civil(Math.floor(t / DAY));
      return [0, 1].flatMap(back => { const m = c.m - back || 12, y = c.m - back ? c.y : c.y - 1; return rule.nths.flatMap(n => { const d = nthWeekday(y, m, rule.span.weekday, n), s = d * DAY + rule.span.at; return d === null ? [] : at(s, s + rule.span.length); }); });
    }
    case 'yearly': { const y0 = yearOf(t); return [-2, -1, 0, 1, 2].flatMap(k => { const s = rule.stay(y0 + k); return s ? at(s.start, s.end, y0 + k) : []; }); }
    default: return rule.list.flatMap(s => at(s.start, s.end));
  }
}

/** Pick a home from the rules that speak at one moment. */
export function decide(model, active) {
  const top = active.filter(a => !active.some(b => model.beats[b.rule][a.rule]));
  if (!top.length) return { home: model.usually >= 0 ? model.usually : NONE, by: -1, top };
  const others = top.filter(a => a.home === OTHER);
  if (!others.length) { const home = top.every(a => a.home === top[0].home) ? top[0].home : CONFLICT; return { home, by: top[0].rule, top }; }
  if (top.length > 1) return { home: CONFLICT, by: top[0].rule, top };
  const under = decide(model, active.filter(a => a !== others[0]));
  return under.home >= 0 ? { home: 1 - under.home, by: others[0].rule, top } : { ...under };
}
const applies = (rule, child) => rule.ok && (!rule.children || rule.children.includes(child));

/** The interpreter. Works on one minute and needs no preparation. */
export function stateAt(model, child, t) {
  if (t < model.from || t >= model.until) return { home: NONE, by: -1, top: [], active: [] };
  const active = [];
  for (const r of model.rules) if (applies(r, child)) for (const home of covers(model, r, t)) active.push({ rule: r.index, home });
  return { ...decide(model, active), active };
}

/** Every stay of one rule that touches the plan, in order. */
export function stays(model, rule) {
  const out = [], { from, until } = model, push = (s, e, y = yearOf(s)) => {
    if (e <= from || s >= until || !inSeason(rule, s)) return;
    const mid = rule.turns.even?.length === 2 || rule.turns.odd?.length === 2 ? halfway(s, e, model.exchange) : e;
    const homes = rule.turns.other ? [OTHER] : mod(y, 2) ? rule.turns.odd : rule.turns.even; if (!homes) return;
    const whole = { from: s, to: e, year: y };
    if (homes.length === 1) out.push({ start: s, end: e, home: homes[0], rule: rule.index, whole }); else out.push({ start: s, end: mid, home: homes[0], rule: rule.index, whole }, { start: mid, end: e, home: homes[1], rule: rule.index, whole });
  };
  if (!rule.ok) return out;
  const y0 = yearOf(from), y1 = yearOf(until);
  switch (rule.kind) {
    case 'weekly': { const step = rule.weeks * WEEK; for (let s = rule.anchor + Math.floor((from - rule.anchor) / step) * step; s < until; s += step) push(s, s + rule.span.length); break; }
    case 'rotate': for (let c = rule.anchor + Math.floor((from - rule.anchor) / rule.cycle) * rule.cycle; c < until; c += rule.cycle) for (const p of rule.steps) if (c + p.end > from && c + p.start < until && inSeason(rule, c + p.start)) out.push({ start: c + p.start, end: c + p.end, home: p.home, rule: rule.index, whole: { from: c + p.start, to: c + p.end, year: yearOf(c + p.start) } }); break;
    case 'monthly': for (let y = y0 - 1; y <= y1; y++) for (let m = 1; m <= 12; m++) for (const n of rule.nths) { const d = nthWeekday(y, m, rule.span.weekday, n); if (d !== null) { const s = d * DAY + rule.span.at; push(s, s + rule.span.length); } } break;
    case 'yearly': for (let y = y0 - 2; y <= y1 + 2; y++) { const s = rule.stay(y); if (s) push(s.start, s.end, y); } break;
    default: for (const s of rule.list) push(s.start, s.end);
  }
  return out.sort((a, b) => a.start - b.start);
}

/** The sweep. Returns touching segments that cover the whole plan. */
export function timeline(model, child, all = model.rules.map(r => stays(model, r)), onMoment = null) {
  const list = all.flatMap((s, i) => (applies(model.rules[i], child) ? s : [])).sort((a, b) => a.start - b.start), cuts = new Set([model.from, model.until]);
  for (const s of list) { if (s.start > model.from) cuts.add(s.start); if (s.end < model.until) cuts.add(s.end); }
  const edges = [...cuts].filter(t => t >= model.from && t <= model.until).sort((a, b) => a - b), segments = []; let active = [], next = 0;
  for (let i = 0; i + 1 < edges.length; i++) {
    const t = edges[i]; active = active.filter(s => s.end > t); while (next < list.length && list[next].start <= t) { if (list[next].end > t) active.push(list[next]); next++; }
    const d = decide(model, active), last = segments.at(-1); if (onMoment) onMoment(active, t, edges[i + 1]);
    const ids = d.home === CONFLICT ? d.top.map(a => a.rule).join() : String(d.by);
    if (last && last.home === d.home && last.ids === ids) last.end = edges[i + 1]; else segments.push({ start: t, end: edges[i + 1], home: d.home, by: d.by, ids, top: d.home === CONFLICT ? d.top.map(a => ({ rule: a.rule, home: a.home })) : null, whole: active.find(a => a.rule === d.by)?.whole ?? null });
  }
  return segments;
}

/** One entry per night: the home at 23:59 on that date. */
export function nightsOf(model, segments) {
  const first = model.from / DAY, out = new Int8Array(model.until / DAY - first); let k = 0;
  for (let i = 0; i < out.length; i++) { const t = (first + i + 1) * DAY - 1; while (segments[k].end <= t) k++; out[i] = segments[k].home; }
  return out;
}
export { dayOf, weekday };
