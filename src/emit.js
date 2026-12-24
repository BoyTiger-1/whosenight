// Back ends. Each takes a compiled plan that has no errors.
import { DAY, WEEK, WEEKDAYS, MONTHS, civil, dayOf, isoDate, isoMoment, clock, longDate, mod } from './calendar.js';
import { stays } from './semantics.js';
import { fullYears, plural, ruleName } from './check.js';
import { list } from './resolve.js';

/** Runs of time at one home, with neighbouring segments joined. */
export function visits(segments) {
  const out = []; for (const s of segments) { const l = out.at(-1); if (l && l.home === s.home) { l.end = s.end; if (!l.by.includes(s.by)) l.by.push(s.by); } else out.push({ start: s.start, end: s.end, home: s.home, by: [s.by] }); } return out;
}

// Spreadsheet cells: quoted when needed, and never read as a formula.
const cell = s => (/^[=+\-@\t]/.test(s) ? `"'${s.replace(/"/g, '""')}"` : /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function toCSV(p) {
  const rows = ['child,night,weekday,home'], first = p.model.from / DAY;
  for (const c of p.children) c.nights.forEach((h, i) => rows.push([cell(c.name), isoDate(first + i), WEEKDAYS[mod(first + i + 3, 7)], cell(p.model.homes[h])].join()));
  return `${rows.join('\r\n')}\r\n`;
}
/**
 * Every change of home for one child: when, from which home, to which, and the
 * rule behind it. A stay that hands back to the usual home names the rule that ends.
 */
export function handovers(p, child = 0) {
  const { model } = p, v = visits(p.children[child].segments), name = b => (b < 0 ? '' : ruleName(model, b)), out = [];
  for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i]; if (a.home < 0 || b.home < 0) continue; const why = name(b.by[0]), end = name(a.by.at(-1)); out.push({ at: b.start, from: a.home, to: b.home, because: why || (end ? `${end} ends` : '') }); }
  return out;
}
/** Handovers as a spreadsheet, one row each, for every child. */
export function toHandovers(p) {
  const rows = ['child,date,weekday,time,from,to,because'];
  p.children.forEach((c, k) => { for (const h of handovers(p, k)) { const d = Math.floor(h.at / DAY); rows.push([cell(c.name), isoDate(d), WEEKDAYS[mod(d + 3, 7)], clock(h.at), cell(p.model.homes[h.from]), cell(p.model.homes[h.to]), cell(h.because)].join()); } });
  return `${rows.join('\r\n')}\r\n`;
}
export function toJSON(p) {
  const { model } = p; return JSON.stringify({ plan: model.plan, homes: model.homes, from: isoDate(model.from / DAY), until: isoDate(model.until / DAY), notes: model.notes.map(n => ({ date: isoDate(n.day), text: n.text })), children: p.children.map(c => ({ name: c.name, stays: visits(c.segments).map(v => ({ home: model.homes[v.home], start: isoMoment(v.start), end: isoMoment(v.end), rules: v.by.map(b => ruleName(model, b).replace(/"/g, '')) })) })) }, null, 2);
}

/**
 * iCalendar, RFC 5545, with floating local times. Pass a home to export only
 * its stays, and `remind` (minutes) for an alarm before each handover. Notes
 * become all-day entries.
 */
export function toICS(p, { home = null, stamp = '20270101T000000Z', remind = 0 } = {}) {
  const { model } = p, esc = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'), at = t => isoMoment(t).replace(/[-:]/g, '') + '00', out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Whosenight//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(model.plan)}`];
  p.children.forEach((c, ci) => { for (const v of visits(c.segments)) if (home === null || v.home === home) out.push('BEGIN:VEVENT', `UID:${ci}-${at(v.start)}-${v.home}@whosenight`, `DTSTAMP:${stamp}`, `DTSTART:${at(v.start)}`, `DTEND:${at(v.end)}`, `SUMMARY:${esc(`${c.name} with ${model.homes[v.home]}`)}`, `DESCRIPTION:${esc(`By ${list(v.by.map(b => ruleName(model, b)))}`)}`, 'TRANSP:TRANSPARENT', ...(remind > 0 && v.start > model.from ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${c.name} goes to ${model.homes[v.home]} at ${clock(v.start)}`)}`, `TRIGGER:-PT${Math.round(remind)}M`, 'END:VALARM'] : []), 'END:VEVENT'); });
  const ymd = d => isoDate(d).replace(/-/g, '');
  model.notes.forEach((n, i) => { if (n.day * DAY >= model.from && n.day * DAY < model.until) out.push('BEGIN:VEVENT', `UID:note-${i}-${ymd(n.day)}@whosenight`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(n.day)}`, `DTEND;VALUE=DATE:${ymd(n.day + 1)}`, `SUMMARY:${esc(n.text)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT'); });
  out.push('END:VCALENDAR'); return `${out.map(fold).join('\r\n')}\r\n`;
}
const bytes = s => new TextEncoder().encode(s).length;
function fold(line) { if (bytes(line) <= 75) return line; const out = []; let cur = ''; for (const ch of line) { if (bytes(cur + ch) > 74) { out.push(cur); cur = ''; } cur += ch; } out.push(cur); return out.join('\r\n '); }

/** Totals the page and the CLI both show. */
export function totals(p, child = 0) {
  const { model } = p, c = p.children[child], first = model.from / DAY, homes = model.homes.map(() => 0), years = new Map(), full = new Set(fullYears(model)), away = model.homes.map(() => ({ nights: 0, from: 0 })), run = model.homes.map(() => 0);
  c.nights.forEach((h, i) => { const y = civil(first + i).y; if (!years.has(y)) years.set(y, { year: y, full: full.has(y), nights: model.homes.map(() => 0) }); if (h >= 0) { homes[h]++; years.get(y).nights[h]++; } model.homes.forEach((_, k) => { run[k] = h === k ? 0 : run[k] + 1; if (run[k] > away[k].nights) away[k] = { nights: run[k], from: first + i - run[k] + 1 }; }); });
  const v = visits(c.segments); return { nights: c.nights.length, homes, years: [...years.values()], away, handovers: v.length - 1, perWeek: ((v.length - 1) * WEEK) / (model.until - model.from) };
}

// ---- JavaScript ----------------------------------------------------------
/**
 * Compile to a JavaScript module with no imports. The order between rules is a
 * partial order, but a plan without errors has one answer at every minute, so
 * any order that respects "beats" gives the same result. That lets the back
 * end turn the graph into a plain chain of ifs, strongest rule first, and drop
 * the rules that never win.
 */
export function toJS(p) {
  if (!p.ok) throw new Error('Only a plan without errors can be compiled');
  const { model } = p, order = chain(model), live = new Set(p.children.flatMap(c => c.segments.map(s => s.by))), flips = order.some(r => r.turns?.other), used = order.filter(r => flips || live.has(r.index)), S = JSON.stringify;
  const helpers = [`const day = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;`, `const mod = (a, n) => ((a % n) + n) % n;`];
  const body = used.map(r => `// ${r.name.replace(/[\r\n\u2028\u2029]/g, ' ')}\nconst r${r.index} = ${ruleJS(model, r)};`);
  if (body.some(x => x.includes('nth('))) helpers.push(`const nth = (y, m, w, n) => { const last = day(y, m + 1, 0), first = day(y, m, 1); if (n < 0) return last - mod(last + 3 - w, 7); const d = first + mod(w - mod(first + 3, 7), 7) + 7 * (n - 1); return d > last ? null : d; };`);
  if (body.some(x => x.includes('find('))) helpers.push('// Stays are [start, end, home], in minutes since 1970. find() is a binary search.', 'const find = (list, t) => { let lo = 0, hi = list.length - 1; while (lo <= hi) { const i = (lo + hi) >> 1; if (t < list[i][0]) hi = i - 1; else if (t >= list[i][1]) lo = i + 1; else return list[i][2]; } return null; };');
  const step = r => { const test = r.children ? `[${r.children}].includes(child) && ` : ''; return r.turns?.other ? `  if (from <= ${used.indexOf(r)} && ${test}r${r.index}(t) !== null) return 1 - decide(child, t, ${used.indexOf(r) + 1});` : `  if (from <= ${used.indexOf(r)} && ${test}(h = r${r.index}(t)) !== null) return h;`; };
  return [`// ${model.plan.replace(/[\r\n\u2028\u2029]/g, ' ')}`, '// Written by the Whosenight compiler. Do not edit: change the plan and compile again.', ...helpers, '', `export const homes = ${S(model.homes)};`, `export const children = ${S(p.children.map(c => c.name))};`, `const FROM = ${model.from}, UNTIL = ${model.until};`, '', ...body, '',
    '// Strongest rule first.', 'function decide(child, t, from = 0) {', '  let h;', ...used.map(step), `  return ${model.usually};`, '}', '',
    '/** Home of a child at a local time such as "2031-12-24T20:00", or null outside the plan. */', 'export function homeAt(time, child = children[0]) {', '  const m = /^(\\d{4})-(\\d{2})-(\\d{2})(?:T(\\d{2}):(\\d{2}))?$/.exec(time), c = children.indexOf(child);', '  if (!m || c < 0) throw new RangeError("Use a time like 2031-12-24T20:00 and a child in the plan");', '  return at(day(+m[1], +m[2], +m[3]) * 1440 + (m[4] === undefined ? 1439 : m[4] * 60 + +m[5]), c);', '}', 'export function at(t, child = 0) { if (t < FROM || t >= UNTIL) return null; return homes[decide(child, t)] ?? null; }', ''].join('\n');
}
/** Rules from strongest to weakest: a topological order of "beats". */
export function chain(model) {
  const left = model.rules.filter(r => r.ok), out = []; while (left.length) { const i = left.findIndex(r => !left.some(o => model.beats[o.index][r.index])); out.push(...left.splice(i, 1)); } return out;
}
function ruleJS(model, r) {
  const pick = r.turns && !r.turns.other ? [r.turns.even, r.turns.odd] : null, single = pick && pick.every(h => h?.length === 1), same = single && pick[0][0] === pick[1][0];
  const home = s => (r.turns?.other ? '0' : same ? `${pick[0][0]}` : `new Date((${s}) * 6e4).getUTCFullYear() % 2 ? ${pick[1]?.[0] ?? null} : ${pick[0]?.[0] ?? null}`);
  if (r.kind === 'rotate' && !r.season) { const cuts = r.steps.slice(0, -1).map(s => `x < ${s.end} ? ${s.home} : `).join(''); return `t => { const x = mod(t - ${r.anchor}, ${r.cycle}); return ${cuts}${r.steps.at(-1).home}; }`; }
  if ((r.kind === 'weekly' || r.kind === 'monthly') && !r.season && (r.turns.other || pick.every(h => !h || h.length === 1))) {
    if (r.kind === 'weekly') return `t => { const x = mod(t - ${r.anchor}, ${r.weeks * WEEK}); return x < ${r.span.length} ? ${home('t - x')} : null; }`;
    return `t => { const d = new Date(t * 6e4), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1; for (const n of [${r.nths}]) for (const k of [m, m - 1]) { const a = nth(y, k, ${r.span.weekday}, n), s = a * 1440 + ${r.span.at}; if (a !== null && t >= s && t < s + ${r.span.length}) return ${home('s')}; } return null; }`;
  }
  // Holidays are resolved now, so the output needs no Easter arithmetic.
  const all = stays(model, r).map(s => `[${s.start},${s.end},${r.turns?.other ? 0 : s.home}]`); return `t => find([${all.join()}], t)`;
}

// ---- Plain words ---------------------------------------------------------
const long = t => { const m = mod(t, DAY); return m === 720 ? 'noon' : `${((Math.floor(m / 60) + 11) % 12) + 1}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''} ${m < 720 ? 'a.m.' : 'p.m.'}`; };
const timeWords = t => (t === 1440 ? 'the end of the day' : long(t)), nthWord = n => (n === -1 ? 'last' : ['', 'first', 'second', 'third', 'fourth', 'fifth'][n]);
function dayWords(d) {
  switch (d.type) {
    case 'fixed': return `${MONTHS[d.month - 1]} ${d.day}`;
    case 'nth': return `the ${nthWord(d.n)} ${WEEKDAYS[d.weekday]} of ${MONTHS[d.month - 1]}`;
    case 'near': return `the ${WEEKDAYS[d.weekday]} ${d.side} ${dayWords(d.base)}`;
    case 'shift': return `${plural(Math.abs(d.by), 'day')} ${d.by < 0 ? 'before' : 'after'} ${dayWords(d.base)}`;
    default: return d.name;
  }
}
/** The agreement as numbered paragraphs, generated from the same tree the checks ran on. */
export function toWords(p) {
  const { model } = p, x = model.exchange, kids = list(model.children.map(c => c.name)), T = t => timeWords(t ?? x), many = model.children.length > 1, out = [];
  const dateWords = d => { const c = civil(d); return `${MONTHS[c.m - 1]} ${c.d}, ${c.y}`; };
  const who = t => (t.type === 'other' ? 'the home that would not otherwise have them' : t.list.map(l => (l.homes.length === 2 ? `${l.homes[0].text} for the first half and ${l.homes[1].text} for the second half` : l.homes[0].text) + (l.years === 'every' ? '' : ` in ${l.years}-numbered years`)).join(', and with '));
  const when = r => {
    const w = r.when, wd = s => `${WEEKDAYS[s.weekday]} at ${T(s.time)}`, yd = s => `${T(s.time)} ${s.day.type === 'shift' ? '' : 'on '}${dayWords(s.day)}`;
    switch (w.type) {
      case 'weekly': return w.weeks === 1 ? `every week from ${wd(w.from)} to ${wd(w.to)}` : `every ${w.weeks === 2 ? 'second' : `${w.weeks}th`.replace('3th', 'third')} week from ${wd(w.from)} to ${wd(w.to)}, the first of these counted from ${dateWords(r.anchor / DAY | 0)}`;
      case 'monthly': return `from ${T(w.from.time)} on the ${list(w.nths.map(nthWord))} ${WEEKDAYS[w.from.weekday]} of each month to the following ${wd(w.to)}`;
      case 'yearly': return `each year from ${yd(w.from)} to ${yd(w.to)}`;
      case 'once': return `once, from ${T(w.from.time)} on ${dateWords(w.from.date.day)} to ${T(w.to.time)} on ${dateWords(w.to.date.day)}`;
      case 'listed': return r.source ? `on the ${w.name.text} dates listed below` : `for the whole of ${w.name.text} each year`;
      default: return '';
    }
  };
  out.push({ title: 'Period', text: `This plan covers ${kids} from ${dateWords(model.from / DAY)} until ${dateWords(model.until / DAY)}. ${many ? 'Their' : `${kids}'s`} homes are ${list(model.homes)}. Unless a paragraph says otherwise, the ${many ? 'children change' : 'child changes'} homes at ${long(x)}.` });
  for (const n of model.ast.nodes) if (n.type === 'season') out.push({ title: n.name.text, text: `${n.name.text} runs each year from ${T(n.from.time)} on ${dayWords(n.from.day)} to ${T(n.to.time)} on ${dayWords(n.to.day)}.` });
  if (model.usually >= 0) out.push({ title: 'Usual home', text: `When no other paragraph applies, ${kids} ${many ? 'are' : 'is'} with ${model.homes[model.usually]}.` });
  for (const r of model.rules) {
    const kid = r.children ? list(r.children.map(i => model.children[i].name)) : kids, be = (r.children ? r.children.length : model.children.length) > 1 ? 'are' : 'is';
    let text = r.kind === 'rotate' ? `${kid} ${be} with ${list(r.when.steps.map(s => `${model.homes[s.index]} for ${plural(s.nights, 'night')}`)).replace(/ and (?=[^,]*$)/, ', then ')}, and then the pattern starts again. The first turn begins on ${dateWords(Math.floor(r.anchor / DAY))}.` : `${kid} ${be} with ${who(r.clause.with.turns)}, ${when(r)}.`;
    if (r.season) text += ` This applies only to stays that begin ${r.season.inside ? 'during' : 'outside'} ${r.season.name}.`;
    if (r.parity && r.kind === 'yearly') text += ` Whether a year is even or odd goes by ${dayWords(baseDay(r.when.from.day))}.`;
    if (r.kind === 'listed' && r.source) text += ` The dates are: ${r.list.map(e => `${longDate(Math.floor(e.start / DAY))}, ${clock(e.start)} to ${longDate(Math.floor(e.end / DAY))}, ${clock(e.end)}`).join('; ')}.`;
    const over = model.rules.filter(o => model.beats[r.index][o.index]).map(o => o.name); if (over.length) text += ` This paragraph comes before ${list(over)}.`;
    if (r.because) text += ` Reason: ${r.because.replace(/\.$/, '')}.`; out.push({ title: r.name, text });
  }
  return out.map(o => ({ ...o, text: o.text.replace(/\.m\.\./g, '.m.') }));
}
const baseDay = d => (d.type === 'shift' || d.type === 'near' ? baseDay(d.base) : d);
export { dayOf };
