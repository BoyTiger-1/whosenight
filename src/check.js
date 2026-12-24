// The static checks. Because a plan has an end date, the compiler does not
// sample: it walks every minute-exact segment of every child's timeline.
import { DAY, WEEK, WEEKDAYS, civil, dayOf, isoDate, clock, longDate, longMoment, mod, weekday } from './calendar.js';
import { diag } from './diagnostics.js';
import { list, OTHER } from './resolve.js';
import { CONFLICT, NONE, nightsOf, stateAt, stays, timeline } from './semantics.js';

const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
export { plural };
export const quote = name => (/^[\p{L}\p{N}][\p{L}\p{M}\p{N}_'’. -]*$/u.test(name) && !/(^|\s)(beats?|and|is|to|in|then|at|has|on|born|from|every|noon|midnight|-)(\s|$)/i.test(name) && !/ {2}|(^|\s)\d+(\s|$)/.test(name) ? name : `"${name}"`);
/** The same for rules, seasons and lists, where fewer words are taken. */
export const quoteRule = name => (/^[\p{L}\p{N}][\p{L}\p{M}\p{N}_'’. -]*$/u.test(name) && !/(^|\s)(beats?|and|is|from|-)(\s|$)/i.test(name) && !/ {2}/.test(name) ? name : `"${name}"`);
const span = minutes => { const h = minutes / 60; return h < 24 ? plural(Math.round(h * 10) / 10, 'hour') : plural(Math.round(h / 24), 'day'); };

/** Where a new "beats" line goes: after the last one, or after the last rule. */
export function orderPosition(ast) {
  let at = -1, kind = '';
  for (const l of ast.lines) if (l.node && ['order', 'rule', 'clause', 'group'].includes(l.node.type)) { if (l.node.type === 'order' || kind !== 'order') { at = l.end; kind = l.node.type; } }
  return { at: at < 0 ? ast.source.length : at, gap: kind === 'order' ? '\n' : '\n\n' };
}
const orderFix = (model, a, b, title) => {
  const p = orderPosition(model.ast), group = a.length > 1 && model.groups.find(g => a.every(i => g.members.includes(i)) && !b.some(i => g.members.includes(i))), text = `${group ? quoteRule(group.name) : list2(a, model)} ${a.length > 1 ? 'beat' : 'beats'} ${list2(b, model)}`; return { title: title ?? text, line: text, winners: a, edits: [{ start: p.at, end: p.at, text: p.gap + text }] }; };
const list2 = (ids, model) => ids.map(i => quoteRule(model.rules[i].name)).join(', ');

export function analyse(model) {
  const out = [], all = model.rules.map(r => stays(model, r)), meets = new Set(), n = model.rules.length;
  const children = model.children.map((c, i) => {
    const segments = timeline(model, i, all, active => { for (const a of active) for (const b of active) if (a.rule < b.rule && (a.home !== b.home || a.home === OTHER)) meets.add(a.rule * n + b.rule); });
    return { name: c.name, segments, nights: nightsOf(model, segments) };
  });
  selfOverlap(model, all, out); conflicts(model, children, out); gaps(model, children, out);
  const clean = !out.some(d => d.severity === 'error');
  winterTrap(model, all, out); ruleNotes(model, all, out);
  if (clean) { deadRules(model, all, children, out); shortStops(model, children, out); idleOrders(model, meets, out); expectations(model, children, out); }
  return { children, diagnostics: out };
}

function selfOverlap(model, all, out) {
  for (const r of model.rules) {
    const s = [...new Map(all[r.index].map(x => [x.whole.from, x.whole])).values()], i = s.findIndex((w, k) => k && w.from < s[k - 1].to); if (i < 0) continue;
    const long = s[i - 1].to - s[i - 1].from > 330 * DAY ? s[i - 1] : s[i], turned = long.to - long.from > 330 * DAY;
    out.push(diag('N208', 'error', turned ? `In ${long.year} the end of ${r.name} comes before its start` : `${r.name} runs into its own next stay on ${longMoment(s[i].from)}`, r.clause.when ?? r.node, { when: long.from, notes: turned ? [`The stay starts on ${longMoment(long.from)}. The next day that matches the end is ${longDate(Math.floor(long.to / DAY))}, almost a year later.`, 'The two days move from year to year. Tie the end to the start, for example "Easter + 3 days".'] : [] }));
  }
}

function conflicts(model, children, out) {
  const pairs = new Map(), n = model.rules.length;
  children.forEach((c, ci) => c.segments.forEach((s, si) => {
    if (s.home !== CONFLICT) return;
    for (const a of s.top) for (const b of s.top) if (a.rule < b.rule && (a.home !== b.home || a.home === OTHER)) {
      const k = a.rule * n + b.rule, p = pairs.get(k) ?? { a: a.rule, b: b.rule, first: null, homes: [a.home, b.home], stays: new Set(), minutes: 0, nights: 0, kids: new Set() };
      if (!p.first || s.start < p.first.start) { p.first = s; p.homes = [a.home, b.home]; } p.stays.add(s.start); p.kids.add(ci); p.minutes += s.end - s.start; p.nights += Math.floor((s.end + 0) / DAY) - Math.floor(s.start / DAY); pairs.set(k, p);
    }
  }));
  const found = [...pairs.values()].filter(p => p.a !== p.b).sort((x, y) => x.first.start - y.first.start), names = h => (h === OTHER ? 'the other home' : model.homes[h]);
  // Holidays against the ordinary week is the common case, so offer it as one line.
  const special = i => ['yearly', 'listed'].includes(model.rules[i].kind), mixed = found.filter(p => special(p.a) !== special(p.b)), up = [...new Set(mixed.map(p => (special(p.a) ? p.a : p.b)))].sort((x, y) => x - y), down = [...new Set(mixed.map(p => (special(p.a) ? p.b : p.a)))].sort((x, y) => x - y);
  for (const p of found) {
    const A = model.rules[p.a], B = model.rules[p.b], count = p.stays.size / p.kids.size, hi = special(p.b) && !special(p.a) ? [B, A] : [A, B];
    const d = diag('N301', 'error', `Two homes at once: ${A.name} says ${names(p.homes[0])}, ${B.name} says ${names(p.homes[1])}`, B.node.name, {
      related: [{ start: A.node.name.start, end: A.node.name.end, label: '' }], when: p.first.start, rules: [p.a, p.b],
      notes: [`First on ${longMoment(p.first.start)}${count > 1 ? `, and ${plural(Math.round(count) - 1, 'more time')} before the plan ends` : ', and only then'}.`, 'The plan does not say which rule comes first.'],
      fixes: [orderFix(model, [hi[0].index], [hi[1].index]), orderFix(model, [hi[1].index], [hi[0].index])],
    });
    if (mixed.length > 1 && mixed.includes(p)) d.fixes.unshift(orderFix(model, up, down));
    out.push(d);
  }
}

function gaps(model, children, out) {
  for (const c of children) {
    const g = c.segments.filter(s => s.home === NONE); if (!g.length) continue;
    const nights = c.nights.reduce((k, h) => k + (h === NONE), 0), per = model.ast.nodes.find(x => x.type === 'period') ?? { start: 0, end: 1 };
    const late = [...model.ast.nodes].reverse().find(x => ['exchange', 'period', 'homes'].includes(x.type)) ?? per;
    out.push(diag('N302', 'error', `${c.name} has no home for ${nights ? plural(nights, 'night') : `part of ${plural(g.length, 'day')}`}`, per, {
      when: g[0].start, notes: [`First from ${longMoment(g[0].start)} to ${longMoment(g[0].end)}.`, '"usually" names the home that applies when no rule does.'],
      fixes: model.homes.map(h => ({ title: `usually ${quote(h)}`, edits: [{ start: late.end, end: late.end, text: `\nusually ${quote(h)}` }] })),
    })); break;
  }
}

/** Two alternating holidays on each side of New Year that always fall to one home. */
function winterTrap(model, all, out) {
  const yearly = model.rules.filter(r => r.ok && r.kind === 'yearly' && r.parity && all[r.index].length > 1);
  for (const a of yearly) for (const b of yearly) {
    if (a === b || !a.partial !== !b.partial || [a, b].some(r => r.turns.even?.length > 1 || r.turns.odd?.length > 1)) continue;
    const pairs = [];
    for (const x of all[a.index]) { const c = civil(Math.floor(x.start / DAY)); if (c.m !== 12) continue; const y = all[b.index].find(z => z.start >= x.start + DAY && z.start <= x.start + 21 * DAY && z.end > dayOf(c.y + 1, 1, 1) * DAY); if (y) pairs.push([x, y]); }
    if (pairs.length < 2 || !pairs.every(([x, y]) => x.home === y.home) || (!a.partial && new Set(pairs.map(p => p[0].home)).size < 2)) continue;
    const [x, y] = pairs[0], who = model.homes[x.home], quiet = b.because || a.because, w = b.clause.with, t = w.turns.list, swap = `with ${t.map(x => `${quote(x.homes[0].text)} in ${x.years === 'even' ? 'odd' : 'even'} years`).join(', ')}`;
    b.trapped = true;
    out.push(diag('N401', quiet ? 'note' : 'warning', `${a.name} and ${b.name} always go to the same home in the same winter`, w, {
      when: x.start, related: [{ start: a.clause.with.start, end: a.clause.with.end, label: '' }],
      notes: [`${who} has ${a.name} from ${longDate(Math.floor(x.start / DAY))} and then ${b.name} from ${longDate(Math.floor(y.start / DAY))}. The next winter ${who} has neither.`, `"In even years" goes by the day named after "from". That day is in ${civil(Math.floor(x.start / DAY)).y} for ${a.name} and in ${y.whole.year} for ${b.name}.`, 'If you meant this, add a "because" line to the rule and the warning goes quiet.'],
      fixes: [{ title: `Swap the years in ${b.name}`, edits: [{ start: w.start, end: w.end, text: swap }] }],
    }));
  }
}

function ruleNotes(model, all, out) {
  const half = model.rules.filter(r => r.ok && r.partial && !r.because && all[r.index].length);
  if (half.length) out.push(diag('N410', 'note', half.length === 1 ? `${half[0].name} says nothing about ${half[0].partial === 'even' ? 'odd' : 'even'} years` : `${half.length} rules cover only even years or only odd years`, half[0].clause.with, { notes: [half.length === 1 ? 'In the other years the rest of the plan decides, as if this rule were not there.' : `${list(half.map(r => r.name))}. In the other years the rest of the plan decides.`] }));
  for (const r of model.rules) {
    if (!r.ok) continue; const when = r.clause.when, quiet = !!r.because, s = all[r.index];
    if (r.kind === 'weekly' && r.weeks > 1) {
      const c = r.clause.counting.counting, off = mod(r.span.weekday - weekday(c.day), 7);
      if (off) out.push(diag('N406', 'warning', `${longDate(c.day)} is a ${WEEKDAYS[weekday(c.day)]}, but the stay starts on ${WEEKDAYS[r.span.weekday]}`, c, { notes: [`The rule counts from ${longDate(c.day + off)}. The other choice, a week earlier, swaps every weekend in the plan.`], fixes: [c.day + off, c.day + off - 7].map(d => ({ title: `counting from ${isoDate(d)} (${WEEKDAYS[weekday(d)]})`, edits: [{ start: c.start, end: c.end, text: isoDate(d) }] })) }));
    }
    if (r.kind === 'listed' && r.source && s.length) {
      const last = Math.max(...r.list.map(e => e.end)); if (model.until - last > 366 * DAY) out.push(diag('N403', quiet ? 'note' : 'warning', `The dates for ${r.source.name.text} stop in ${civil(Math.floor(last / DAY)).y}, but the plan runs to ${civil(Math.floor(model.until / DAY)).y}`, r.source.name, { when: last, notes: [`After ${longDate(Math.floor(last / DAY))} the rule ${r.name} does nothing and the ordinary schedule applies.`, 'Add the later years when the school publishes them.'] }));
    }
    if (r.kind === 'yearly' && r.parity && !r.trapped && !quiet) {
      const x = s.find(e => civil(Math.floor(e.whole.from / DAY)).y !== civil(Math.floor((e.whole.to - 1) / DAY)).y);
      if (x) out.push(diag('N408', 'note', `${r.name} runs over New Year, so say which year counts`, r.clause.with, { notes: [`Here the stay from ${longDate(Math.floor(x.whole.from / DAY))} to ${longDate(Math.floor(x.whole.to / DAY))} counts as ${x.whole.year}, ${mod(x.whole.year, 2) ? 'an odd' : 'an even'} year, because the "from" day is in ${x.whole.year}.`] }));
    }
    if (r.turns && !r.turns.other && (r.turns.even?.length === 2 || r.turns.odd?.length === 2)) {
      const wholes = [...new Map(s.map(e => [e.whole.from, e.whole])).values()], odd = wholes.filter(w => (Math.floor(w.to / DAY) - Math.floor(w.from / DAY)) % 2), extra = model.homes.map((_, h) => odd.filter(w => { const t = mod(w.year, 2) ? r.turns.odd : r.turns.even; return t?.length === 2 && t[0] === h; }).length);
      if (odd.length) out.push(diag('N405', 'note', `${r.name} has an odd number of nights in ${plural(odd.length, 'year')} out of ${wholes.length}`, when, { notes: [`The first half gets the extra night: ${list(model.homes.map((h, i) => [h, extra[i]]).filter(e => e[1]).map(([h, k]) => `${h} ${plural(k, 'time')}`))}.`] }));
    }
    const late = [r.span?.at, r.span && mod(r.span.at + r.span.length, DAY), ...(r.kind === 'yearly' || r.kind === 'listed' ? s.slice(0, 1).flatMap(e => [mod(e.whole.from, DAY), mod(e.whole.to, DAY)]) : [])].find(m => m !== undefined && (m >= 1320 || m < 360));
    if (late !== undefined && !quiet) out.push(diag('N407', 'note', `${r.name} has a handover at ${clock(late)}`, when, { notes: ['Most children are asleep then. If the time only marks a calendar day, the handover before bed may be clearer.'] }));
  }
}

function deadRules(model, all, children, out) {
  if (model.rules.length > 60) return;
  for (const r of model.rules) {
    if (!r.ok) continue; const report = (message, notes) => out.push(diag('N402', r.because ? 'note' : 'warning', message, r.node.name, { notes }));
    if (!all[r.index].length) { report(`${r.name} never happens during the plan`, [`The plan runs from ${longDate(model.from / DAY)} to ${longDate(model.until / DAY)}.`]); continue; }
    const without = { ...model, rules: model.rules.map(x => (x === r ? { ...x, ok: false } : x)) }, some = all.map((s, i) => (i === r.index ? [] : s));
    let changes = false; for (let c = 0; c < children.length && !changes; c++) changes = !sameHomes(children[c].segments, timeline(without, c, some));
    if (changes) continue;
    const wins = children.some(c => c.segments.some(s => s.by === r.index)), first = all[r.index][0];
    report(wins ? `${r.name} never changes where ${model.children.length > 1 ? 'the children are' : `${model.children[0].name} is`}` : `${r.name} never takes effect`, [wins ? 'Every time it applies, the child would be at that home anyway.' : `Something always beats it or already agrees. On ${longDate(Math.floor(first.start / DAY))}, for example, the plan goes by ${ruleName(model, stateAt(model, 0, first.start).by)}.`]);
  }
}
function sameHomes(a, b) {
  let i = 0, j = 0;
  while (i < a.length && j < b.length) { if (a[i].home !== b[j].home) return false; if (a[i].end === b[j].end) { i++; j++; } else if (a[i].end < b[j].end) i++; else j++; }
  return true;
}
export const ruleName = (model, by) => (by < 0 ? '"usually"' : model.rules[by].name);

function shortStops(model, children, out) {
  const seen = new Map();
  for (const c of children) c.segments.forEach((s, i) => {
    const p = c.segments[i - 1], q = c.segments[i + 1]; if (!p || !q || s.end - s.start > 180 || p.home !== q.home || s.home === p.home || p.home < 0) return;
    if (s.by >= 0 && s.whole && s.whole.to - s.whole.from === s.end - s.start) return;        // the short stay was asked for
    const k = `${p.by},${q.by}`, e = seen.get(k) ?? { s, p, q, c, n: 0 }; e.n++; seen.set(k, e);
  });
  for (const { s, p, q, c, n } of [...seen.values()].slice(0, 5)) {
    const r = model.rules[q.by >= 0 ? q.by : p.by]; if (!r) continue;
    out.push(diag('N404', r.because ? 'note' : 'warning', `${c.name} is with ${model.homes[s.home]} for only ${span(s.end - s.start)} between ${ruleName(model, p.by)} and ${ruleName(model, q.by)}`, r.clause.when, { when: s.start, notes: [`First on ${longMoment(s.start)}, until ${clock(s.end)}${n > 1 ? `. It happens ${plural(n, 'time')}` : ''}.`, 'Line up the two times to avoid the extra trip.'] }));
  }
}

function idleOrders(model, meets, out) {
  const n = model.rules.length;
  for (const o of model.orders) if (o.pairs.length && !o.pairs.some(([a, b]) => meets.has(Math.min(a, b) * n + Math.max(a, b)))) out.push(diag('N409', 'note', 'This order never matters', o.node, { notes: ['These rules never ask for different homes at the same moment during the plan.'] }));
}

/** Calendar years that fall fully inside the plan. */
export function fullYears(model) { const a = civil(model.from / DAY), b = civil(model.until / DAY), out = []; for (let y = a.m === 1 && a.d === 1 ? a.y : a.y + 1; y < b.y; y++) out.push(y); return out; }

function expectations(model, children, out) {
  const first = model.from / DAY, name = h => model.homes[h];
  for (const e of model.expects) {
    if (e.homeIndex === -1 || e.childIndex === -1) continue;
    const miss = (message, when, notes = []) => out.push(diag('N501', 'error', message, e.node, { when, notes })), why = (c, t) => { const s = stateAt(model, c, t); return `${longMoment(t)}: with ${name(s.home)}, by ${ruleName(model, s.by)}.`; };
    const inside = t => t >= model.from && t < model.until;
    if (e.type === 'together') { const c = children.findIndex((x, i) => i && !sameHomes(children[0].segments, x.segments)); if (c > 0) { let t = model.from; for (const s of children[0].segments) { const o = children[c].segments.find(z => z.end > s.start && z.start < s.end && z.home !== s.home); if (o) { t = Math.max(s.start, o.start); break; } } miss(`${children[0].name} and ${children[c].name} are not always together`, t, [`First apart on ${longMoment(t)}.`]); } continue; }
    for (let c = 0; c < children.length; c++) {
      const kid = children[c], who = children.length > 1 ? `${kid.name}: ` : ''; if (e.type === 'where' && e.childIndex !== c) continue; const before = out.length;
      if (e.type === 'share') {
        const years = fullYears(model), ranges = years.length ? years.map(y => [`${y}`, dayOf(y, 1, 1) - first, dayOf(y + 1, 1, 1) - first]) : [['the whole plan', 0, kid.nights.length]], bad = [];
        for (const [label, a, b] of ranges) { let k = 0; for (let i = a; i < b; i++) k += kid.nights[i] === e.homeIndex; const v = e.percent ? (100 * k) / (b - a) : k; if (e.least ? v < e.amount : v > e.amount) bad.push({ label, k, v, a, total: b - a }); }
        if (bad.length) miss(`${who}${name(e.homeIndex)} has ${plural(bad[0].k, 'night')}${e.percent ? ` (${bad[0].v.toFixed(1)}%)` : ''} in ${bad[0].label}, not at ${e.least ? 'least' : 'most'} ${e.amount}${e.percent ? '%' : ''}`, (first + bad[0].a) * DAY, bad.length > 1 ? [`Also in ${list([...bad.slice(1, 6).map(b => `${b.label} (${b.k})`), ...(bad.length > 6 ? [plural(bad.length - 6, 'more year')] : [])])}.`] : []);
      } else if (e.type === 'away') {
        let run = 0, worst = 0, at = 0, times = 0; kid.nights.forEach((h, i) => { run = h === e.homeIndex ? 0 : run + 1; if (run === e.max + 1) times++; if (run > worst) { worst = run; at = i - run + 1; } });
        if (worst > e.max) miss(`${who}${plural(worst, 'night')} in a row away from ${name(e.homeIndex)}, more than ${e.max}`, (first + at) * DAY + 1439, [`The longest is from ${longDate(first + at)} to ${longDate(first + at + worst - 1)}. The limit breaks ${plural(times, 'time')}.`]);
      } else if (e.type === 'handovers') {
        const weeks = new Map(); kid.segments.forEach((s, i) => { if (i && kid.segments[i - 1].home !== s.home) { const w = Math.floor((s.start / DAY + 3) / 7); weeks.set(w, (weeks.get(w) ?? 0) + 1); } });
        const bad = [...weeks].filter(([, k]) => k > e.max); if (bad.length) miss(`${who}${bad[0][1]} handovers in the week of ${longDate(bad[0][0] * 7 - 3)}, more than ${e.max}`, (bad[0][0] * 7 - 3) * DAY, [`It happens in ${plural(bad.length, 'week')}.`]);
      } else if (e.type === 'hours') {
        const bad = kid.segments.filter((s, i) => i && kid.segments[i - 1].home !== s.home && (mod(s.start, DAY) < e.from || mod(s.start, DAY) > e.to)); if (bad.length) miss(`${who}a handover at ${clock(bad[0].start)}, outside ${clock(e.from)} to ${e.to === 1440 ? '24:00' : clock(e.to)}`, bad[0].start, [`First on ${longMoment(bad[0].start)}. It happens ${plural(bad.length, 'time')}.`]);
      } else if (e.type === 'where') {
        const t = e.date.day * DAY + e.time; if (!inside(t)) miss(`${longDate(e.date.day)} is outside the plan`, model.from); else { const s = stateAt(model, c, t); if (s.home !== e.homeIndex) miss(`${kid.name} is with ${name(s.home)} on ${longMoment(t)}, not with ${name(e.homeIndex)}`, t, [why(c, t)]); }
      } else {
        const a = civil(first).y, b = civil(model.until / DAY).y, moments = []; for (let y = a; y <= b; y++) { const d = e.at(y); if (d !== null && inside(d * DAY + e.time)) moments.push({ y, t: d * DAY + e.time, home: stateAt(model, c, d * DAY + e.time).home }); }
        if (e.type === 'alternates') { const i = moments.findIndex((m, k) => k && m.home === moments[k - 1].home); if (i > 0) miss(`${who}${name(moments[i].home)} has this day in both ${moments[i - 1].y} and ${moments[i].y}`, moments[i].t, [why(c, moments[i - 1].t), why(c, moments[i].t)]); } else {
          const bad = moments.filter(m => (e.years === 'every' || (e.years === 'even') === !(m.y % 2)) && m.home !== e.homeIndex); if (bad.length) miss(`${who}${name(bad[0].home)} has this day in ${bad[0].y}, not ${name(e.homeIndex)}`, bad[0].t, [why(c, bad[0].t), ...(bad.length > 1 ? [`Also in ${list(bad.slice(1, 8).map(m => m.y))}.`] : [])]);
        }
      }
      if (out.length > before && e.type !== 'where' && children.length > 1 && children.every(k => sameHomes(k.segments, children[0].segments))) { out.at(-1).message = out.at(-1).message.replace(who, ''); break; }
    }
  }
}
export { WEEK };
