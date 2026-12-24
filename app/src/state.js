// The calendar in front of you. It is one text, compiled again after every
// change. Pages read `S.plan` and call `edit`; nothing else holds a schedule.
import { compile, DAY, civil, dayOf, stateAt, parseIso, HOLIDAYS, clock, mod, WEEKDAYS, MONTHS, SHORT_MONTHS, weekday, daysIn, visits, longDate } from '@night';
import { store, example } from './store.js';
import { threads } from './weave.js';
import { say, unpack } from './util.js';

const session = { get(k) { try { return JSON.parse(sessionStorage.getItem(`whosenight.${k}`)); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(`whosenight.${k}`, JSON.stringify(v)); } catch { /* private window */ } } };
export const S = { source: '', plan: null, child: 0, day: null, y: 2027, m: 1, first: !store.has, guest: false, listeners: new Set(), get sample() { return !store.has && !this.guest; } };
let past = session.get('past'); if (!Array.isArray(past)) past = [];

function take(source) {
  S.source = source; S.plan = compile(source); if (!S.plan.children) return; S.child = Math.min(S.child, S.plan.children.length - 1); S.threads = threads(S.plan, S.child);
  const t = S.threads; S.two = t.clash.reduce((k, c) => k + (c === 1), 0); S.none = t.clash.reduce((k, c) => k + (c === 2), 0);
}
/** Look at the saved calendar again, in case the back of the page changed it. */
export function sync() { if (S.guest) return; const now = store.current; if (now !== S.source) { if (S.source) remember(S.source); take(now); home(); } if (!S.plan) take(now); }
const remember = s => { past.push(s); past = past.slice(-40); session.set('past', past); };
export function edit(source, message = '') {
  if (source === S.source) return; if (S.guest && store.has) store.keep(`${compile(store.current).model.plan} (before)`, store.current); S.guest = false; S.first = false;
  remember(S.source); take(source); store.current = source; if (message) say(message); changed();
}
export const canUndo = () => past.length > 0;
export function undo() { const s = past.pop(); if (s === undefined) return; session.set('past', past); take(s); store.current = s; say('Rubbed out the last change.'); changed(); }
export function changed() { for (const f of S.listeners) f(); }
export function open(source, { guest = false, keep = true } = {}) { if (!guest && keep && store.has && store.current !== source) store.keep(compile(store.current).model.plan, store.current); S.guest = guest; S.first = false; S.day = null; S.child = 0; take(source); if (!guest) { past = []; session.set('past', past); store.current = source; } home(); changed(); }
export async function openLink(z) { try { const s = await unpack(z); if (s === store.current) { S.guest = false; take(s); } else open(s, { guest: true }); return true; } catch { say('This link is damaged. Your own calendar is shown instead.'); return false; } }
export const setChild = i => { S.child = i; take(S.source); changed(); };

export const today = () => { const t = new Date(); return dayOf(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
export const firstDay = () => S.plan.model.from / DAY, lastDay = () => S.plan.model.until / DAY - 1, inPlan = d => d >= firstDay() && d <= lastDay();
/** Which page the calendar hangs open on. */
export function home() {
  if (!S.plan.children) return; if (S.first) { const d = dayOf(2028, 12, 23); if (S.source === example('start-here')) { S.day = d; S.y = 2028; S.m = 12; return; } }
  const d = inPlan(today()) ? today() : firstDay(), c = civil(d); S.y = c.y; S.m = c.m; S.day = inPlan(today()) ? d : null;
}
export const show = d => { const c = civil(d); S.y = c.y; S.m = c.m; S.day = d; };

// ---- words ----
export const hour = t => { const m = mod(t, DAY); return m === 720 ? 'noon' : m === 0 ? 'midnight' : `${((Math.floor(m / 60) + 11) % 12) + 1}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''}\u00a0${m < 720 ? 'am' : 'pm'}`; };
export const fullDay = d => { const c = civil(d); return `${WEEKDAYS[weekday(d)]} ${c.d} ${MONTHS[c.m - 1]}`; };
export const shortDay = d => { const c = civil(d); return `${WEEKDAYS[weekday(d)].slice(0, 3)} ${c.d} ${SHORT_MONTHS[c.m - 1]}`; };
export const kidNames = (p = S.plan) => { const c = p.model.children.map(x => x.name); return c.length < 2 ? c[0] : `${c.slice(0, -1).join(', ')} and ${c.at(-1)}`; };
export const at = name => (/s$/i.test(name) ? `${name}’` : `${name}’s`);

/** Everything the page says about one night. */
export function nightOf(d, child = S.child) {
  const { model, children } = S.plan, seg = children[child].segments, bad = seg.find(s => s.home < 0 && s.start < (d + 1) * DAY && s.end > d * DAY), t = bad ? Math.max(bad.start, d * DAY) : (d + 1) * DAY - 1, s = stateAt(model, child, t);
  const claims = s.home === -2 ? s.top.map(a => ({ rule: model.rules[a.rule].name, home: a.home })) : [], lit = s.home >= 0 ? [s.home] : s.home === -2 ? [...new Set(claims.flatMap(c => (c.home < 0 ? [0, 1] : [c.home])))] : [];
  const next = s.home >= 0 ? visits(seg).find(v => v.start > t) : null;
  return { day: d, home: s.home, lit, claims, by: s.by >= 0 ? model.rules[s.by].name : '', next, at: bad ? bad.start : null, rest: s };
}

/** "Christmas 2031", "24 dec 2031", "2031-12-24", "Maya's birthday 2030". */
export function findDay(text) {
  const t = text.trim().toLowerCase().replace(/’/g, "'").replace(/,/g, ' ').replace(/\s+/g, ' '); if (!t) return null; const iso = parseIso(t); if (iso) return { day: iso.day };
  if (/^(today|tonight)$/.test(t)) return { day: today() }; if (t === 'tomorrow') return { day: today() + 1 };
  const y = /\b(20\d\d)\b/.exec(t), base = Math.max(today(), firstDay()), rest = t.replace(/\b20\d\d\b/, '').replace(/\b(on|of|the|in|night)\b/g, ' ').replace(/\s+/g, ' ').trim(), upcoming = f => { if (y) return f(+y[1]); const c = civil(base).y; for (let k = c; k < c + 3; k++) { const d = f(k); if (d !== null && d >= base) return d; } return null; };
  const mo = MONTHS.findIndex(m => new RegExp(`\\b${m.slice(0, 3).toLowerCase()}[a-z]*\\b`).test(rest)), n = /\b(\d{1,2})(st|nd|rd|th)?\b/.exec(rest);
  if (mo >= 0 && n) { const d = upcoming(k => (+n[1] >= 1 && +n[1] <= daysIn(k, mo + 1) ? dayOf(k, mo + 1, +n[1]) : null)); return d === null ? null : { day: d }; }
  for (const c of S.plan.model.children) if (c.born !== null && rest.includes('birthday') && (S.plan.model.children.length === 1 || rest.includes(c.name.toLowerCase()))) { const b = civil(c.born); return { day: upcoming(k => dayOf(k, b.m, Math.min(b.d, daysIn(k, b.m)))) }; }
  const names = Object.keys(HOLIDAYS), short = { christmas: 'Christmas Day', xmas: 'Christmas Day', 'new year': "New Year's Day", 'new years': "New Year's Day", 'mothers day': "Mother's Day", 'fathers day': "Father's Day", '4th july': 'Independence Day' }, hit = short[rest] ?? names.find(x => x.toLowerCase() === rest) ?? (rest.length > 3 ? names.find(x => x.toLowerCase().startsWith(rest)) : null);
  if (hit) return { day: upcoming(HOLIDAYS[hit]), name: hit };
  const wd = WEEKDAYS.findIndex(w => w.toLowerCase() === rest); if (wd >= 0) return { day: base + mod(wd - weekday(base), 7) };
  if (mo >= 0) return { day: upcoming(k => (y ? dayOf(k, mo + 1, 1) : dayOf(k, mo + 1, daysIn(k, mo + 1)))), month: true }; return null;
}
export { clock, longDate };
