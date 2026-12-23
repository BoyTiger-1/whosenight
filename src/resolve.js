// Syntax tree to a checked model of the plan. Names become numbers, default
// times are filled in and "beats" lines become a transitive relation.
import { DAY, WEEKDAYS, HOLIDAYS, LISTED_DAYS, civil, dayOf, daysIn, weekday, nthWeekday, mod, isoDate, longDate } from './calendar.js';
import { diag, closest } from './diagnostics.js';

export const OTHER = -3;
const MAX_YEARS = 40, MAX_RULES = 200;

export function resolve(ast) {
  const out = [...ast.diagnostics], error = (code, msg, span, extra) => out.push(diag(code, 'error', msg, span, extra));
  const of = type => ast.nodes.filter(n => n.type === type), key = s => s.toLowerCase();
  const only = type => { const [first, ...more] = of(type); for (const m of more) error('N202', `The plan already has a "${type === 'period' ? 'from ... until' : type}" line`, m, { related: [{ ...first, label: 'first one' }] }); return first; };
  const table = (nodes, what) => { const map = new Map(); for (const n of nodes) { const old = map.get(key(n.text)); if (old) error('N202', `There are two ${what} called ${n.text}`, n, { related: [{ start: old.start, end: old.end, label: 'first one' }] }); else map.set(key(n.text), { ...n, index: map.size }); } return map; };
  const find = (map, n, what, where = '') => {
    const hit = map.get(key(n.text)); if (hit) return hit.index;
    const names = [...map.values()].map(v => v.text), near = closest(n.text, names);
    error('N201', `There is no ${what} called "${n.text}"${near ? `. Did you mean ${near}?` : ''}`, n, { fixes: near ? [{ title: `Change it to ${near}`, edits: [{ start: n.start, end: n.end, text: near }] }] : [], notes: near ? [] : [names.length ? `The plan has ${list(names)}.${where}` : `The plan has no ${what} yet.`] });
    return -1;
  };

  const top = { start: 0, end: ast.source.split('\n')[0].length || 1 };
  const homesNode = only('homes'), homes = table(homesNode?.names ?? [], 'homes');
  const broke = word => ast.lines.some(l => l.bad && l.text.trim().toLowerCase().startsWith(word));
  if (!homesNode && !broke('home')) error('N203', 'The plan has no homes', top, { notes: ['Add a line like "homes Ana, Ben".'] });
  else if (homesNode && homes.size < 2) error('N203', 'A plan needs at least two homes', homesNode);
  if (homes.size > 6) error('N203', 'A plan can have up to six homes', homesNode);
  const children = table(of('child').map(c => ({ ...c.name, born: c.born })), 'children');
  const kids = [...children.values()].map(c => ({ name: c.text, born: c.born?.day ?? null }));

  // Period
  const period = only('period'); let from = 0, until = 0;
  if (!period) { if (!broke('from')) error('N203', 'The plan does not say when it starts and ends', top, { notes: ['Add a line like "from 2027-01-04 until 2035-06-30".'] }); } else {
    from = period.from.day; until = from + 366;
    if (period.until) until = period.until.day; else {
      const i = find(children, period.child, 'child');
      if (i >= 0 && kids[i].born === null) error('N203', `The plan ends on a birthday, but ${kids[i].name}'s birth date is not given`, period.child, { notes: [`Write "child ${kids[i].name} born 2019-03-14".`] });
      else if (i >= 0) { const b = civil(kids[i].born), y = b.y + period.age; until = dayOf(y, b.m, Math.min(b.d, daysIn(y, b.m))); }
    }
    if (until <= from) { error('N207', `The plan ends on ${longDate(until)}, before it starts`, period); until = from + 366; } else if (until - from > MAX_YEARS * 366) { error('N203', `A plan can cover up to ${MAX_YEARS} years`, period); until = from + 366; }
  }
  const exchangeNode = only('exchange'), exchange = exchangeNode?.time ?? null; let missing = null;
  const timeOr = (t, span) => { if (t !== null) return t; if (exchange === null) missing ??= span; return exchange ?? 1080; };
  const usuallyNode = only('usually'), usually = usuallyNode ? find(homes, usuallyNode.home, 'home') : -1;

  // Named days
  const days = new Map(Object.entries(HOLIDAYS).map(([n, f]) => [key(n), { name: n, at: f }]));
  for (const c of kids) if (c.born !== null) { const b = civil(c.born); days.set(key(`${c.name}'s birthday`), { name: `${c.name}'s birthday`, at: y => dayOf(y, b.m, Math.min(b.d, daysIn(y, b.m))) }); }
  const own = table(of('day').map(d => d.name), 'days');
  const compileDay = (n, seen = []) => {
    if (n.type === 'fixed') return y => dayOf(y, n.month, Math.min(n.day, daysIn(y, n.month)));
    if (n.type === 'nth') return y => nthWeekday(y, n.month, n.weekday, n.n);
    if (n.type === 'shift') { const f = compileDay(n.base, seen); return y => { const d = f(y); return d === null ? null : d + n.by; }; }
    if (n.type === 'near') { const f = compileDay(n.base, seen); return y => { const d = f(y); if (d === null) return null; const gap = n.side === 'before' ? mod(weekday(d) - n.weekday, 7) || 7 : mod(n.weekday - weekday(d), 7) || 7; return n.side === 'before' ? d - gap : d + gap; }; }
    const k = key(n.name), mine = of('day').find(d => key(d.name.text) === k);
    if (mine && !seen.includes(k)) return compileDay(mine.day, [...seen, k]);
    if (days.has(k)) return days.get(k).at;
    const options = [...[...days.values()].map(d => d.name), ...of('day').map(d => d.name.text)], near = closest(n.name, options), birthday = /^(.*)'s birthday$/i.exec(n.name);
    const listed = LISTED_DAYS.find(d => key(d) === k);
    error('N201', listed ? `The date of ${listed} is not fixed in advance everywhere, so the language does not guess it` : mine ? `The day "${n.name}" is defined by itself` : `There is no day called "${n.name}"${near ? `. Did you mean ${near}?` : ''}`, n, {
      notes: listed ? [`List the dates your family uses: "dates ${listed}", then one line per year, and "every ${listed}" in the rule.`] : birthday && children.has(key(birthday[1])) ? [`Give a birth date: "child ${birthday[1]} born 2019-03-14".`] : near ? [] : ['Use a date like Dec 24, "4th Thursday of November", or add your own with "day Family reunion is Aug 12".'],
      fixes: near && !listed ? [{ title: `Change it to ${near}`, edits: [{ start: n.start, end: n.end, text: near }] }] : [],
    });
    return () => null;
  };
  for (const d of of('day')) compileDay(d.day, [key(d.name.text)]);

  // Lists of dates
  const listNodes = ast.nodes.filter(n => n.type === 'dates' || n.type === 'season'), lists = table(listNodes.map(d => d.name), 'lists of dates');
  // A stay between two days of the year. y is the year of the named day in "from".
  const yearly = (w, span) => {
    const f = compileDay(w.from.day), g = compileDay(w.to.day), a = timeOr(w.from.time, span), b = timeOr(w.to.time, span);
    return y => {
      const s = f(y); if (s === null) return null; const start = s * DAY + a;
      for (let k = y - 1; k <= y + 2; k++) { const e = g(k); if (e !== null && e * DAY + b > start) return { start, end: e * DAY + b }; } return null;
    };
  };
  const entries = listNodes.map(d => {
    if (d.type === 'season') { const stay = yearly(d, d), out = []; for (let y = civil(from).y - 2; y <= civil(until).y + 2; y++) { const s = stay(y); if (s) out.push({ ...s, node: d }); } if (out.some((e, i) => i && e.start < out[i - 1].end)) error('N208', `The season ${d.name.text} runs into the next one`, d); return out; }
    const e = d.entries.map(x => ({ start: x.from.day * DAY + timeOr(x.fromTime, x), end: x.to.day * DAY + timeOr(x.toTime, x), node: x })).filter(x => { if (x.end > x.start) return true; error('N207', 'This entry ends before it starts', x.node); return false; }).sort((a, b) => a.start - b.start);
    for (let i = 1; i < e.length; i++) if (e[i].start < e[i - 1].end) error('N208', 'Two entries of the list overlap', e[i].node, { related: [{ ...e[i - 1].node, label: 'overlaps this one' }] });
    if (!d.entries.length && !ast.lines.some(l => l.bad)) error('N209', `The list "${d.name.text}" has no dates`, d, { notes: ['Add lines under it like "  2027-04-05 to 2027-04-11".'] });
    return e;
  });

  // Rules
  const ruleNodes = of('rule'), ruleTable = table(ruleNodes.map(r => r.name), 'rules'), rules = [];
  if (ruleNodes.length > MAX_RULES) error('N203', `A plan can have up to ${MAX_RULES} rules`, ruleNodes[MAX_RULES]);
  for (const node of ruleNodes.slice(0, MAX_RULES)) {
    const get = w => node.clauses.find(c => c.word === w), when = node.clauses.find(c => c.when)?.when, turns = get('with')?.turns, counting = get('counting')?.counting ?? null, name = node.name.text;
    const rule = { index: rules.length, name, node, when, because: get('because')?.because ?? null, children: null, turns: null, ok: true, clause: { with: get('with'), when: node.clauses.find(c => c.when), counting: get('counting') } };
    rules.push(rule);
    if (get('for')) rule.children = get('for').children.map(c => find(children, c, 'child')).filter(i => i >= 0);
    if (!when || (!turns && when.type !== 'rotate')) {
      rule.ok = false; if (!node.broken) error('N209', `The rule "${name}" does not say ${!when ? 'when it applies' : 'who the child is with'}`, node.name, { notes: [!when ? 'Add a line like "every 2 weeks from Friday to Sunday".' : 'Add a line like "with Ben" or "with Ana in even years, Ben in odd years".'] }); continue;
    }
    if (when.type === 'rotate') { if (turns) { error('N102', 'A rotation names the homes itself, so it has no "with" line', get('with')); rule.ok = false; } when.steps.forEach(s => { s.index = find(homes, s.home, 'home'); if (s.index < 0) rule.ok = false; }); } else if (turns.type === 'other') { rule.turns = { other: true }; if (homes.size !== 2) { error('N102', '"The other home" only works with exactly two homes', get('with')); rule.ok = false; } } else {
      rule.turns = { even: null, odd: null }; let years = 'every';
      for (const t of turns.list) { const h = t.homes.map(x => find(homes, x, 'home')); if (h.includes(-1)) rule.ok = false; if (t.years === 'every') rule.turns.even = rule.turns.odd = h; else { rule.turns[t.years] = h; years = 'parity'; } if (h.length === 2 && exchange === null) missing ??= get('with'); }
      rule.parity = years === 'parity';
      if (rule.parity && (when.type === 'weekly' || when.type === 'monthly') && turns.list.length < 2) rule.partial = turns.list[0].years;
      else if (rule.parity && turns.list.length < 2) rule.partial = turns.list[0].years;
    }
    // When
    const repeat = (when.type === 'weekly' && when.weeks > 1) || when.type === 'rotate';
    if (repeat && !counting && !node.broken) {
      const wd = when.type === 'weekly' ? when.from.weekday : weekday(from), first = from + mod(wd - weekday(from), 7), at = node.clauses.at(-1).end;
      const fix = d => ({ title: `counting from ${isoDate(d)} (${WEEKDAYS[weekday(d)]})`, edits: [{ start: at, end: at, text: `\n  counting from ${isoDate(d)}` }] });
      error('N204', when.type === 'rotate' ? 'The rotation does not say which day it starts' : `"Every ${when.weeks} weeks" does not say which weeks`, rule.clause.when, { fixes: when.type === 'rotate' ? [fix(from)] : [fix(first), fix(first + 7)] }); rule.ok = false;
    } else if (repeat && !counting) rule.ok = false;
    if (counting && !repeat) error('N102', 'Only "every 2 weeks" (or more) and "rotate" need a counting date', get('counting'));
    const span = rule.clause.when, limit = get('during') ?? get('outside');
    if (get('during') && get('outside')) error('N102', 'Use "during" or "outside", not both', get('outside'));
    if (limit) { const i = find(lists, limit.season, 'season or list of dates'); if (i < 0) rule.ok = false; else rule.season = { inside: limit.word === 'during', list: entries[i], name: limit.season.text }; }
    if (when.type === 'weekly' || when.type === 'monthly') {
      const a = timeOr(when.from.time, span), b = timeOr(when.to.time, span); let length = mod(when.to.weekday - when.from.weekday, 7) * DAY + b - a; if (length <= 0) length += 7 * DAY;
      rule.span = { weekday: when.from.weekday, at: a, length };
      if (when.type === 'weekly') { rule.kind = 'weekly'; rule.weeks = when.weeks; const base = counting ? counting.day : from; rule.anchor = (base + mod(when.from.weekday - weekday(base), 7)) * DAY + a; } else { rule.kind = 'monthly'; rule.nths = when.nths; }
    } else if (when.type === 'rotate') {
      rule.kind = 'rotate'; rule.anchor = (counting?.day ?? from) * DAY + timeOr(null, span); rule.steps = []; let t = 0;
      for (const s of when.steps) { rule.steps.push({ start: t, end: (t += s.nights * DAY), home: s.index }); } rule.cycle = t;
    } else if (when.type === 'yearly') {
      rule.kind = 'yearly'; rule.stay = yearly(when, span);
    } else if (when.type === 'once') {
      const s = when.from.date.day * DAY + timeOr(when.from.time, span), e = when.to.date.day * DAY + timeOr(when.to.time, span); rule.kind = 'listed'; rule.list = [{ start: s, end: e }];
      if (e <= s) { error('N207', 'This stay ends before it starts', span); rule.ok = false; }
    } else { const i = find(lists, when.name, 'list of dates', ' For a holiday, write "every year from ... to ...".'); rule.kind = 'listed'; rule.list = i < 0 ? [] : entries[i]; rule.source = i >= 0 && listNodes[i].type === 'dates' ? listNodes[i] : null; if (i < 0) rule.ok = false; }
  }
  if (missing) error('N205', 'This stay has no time of day', missing, { notes: ['Give the plan a usual handover time.'], fixes: [{ title: 'exchange at 18:00', edits: [{ start: period?.end ?? 0, end: period?.end ?? 0, text: period ? '\nexchange at 18:00' : 'exchange at 18:00\n' }] }] });

  // Order between rules
  const groups = new Map();
  for (const g of of('group')) { if (ruleTable.has(key(g.name.text)) || groups.has(key(g.name.text))) error('N202', `The name "${g.name.text}" is already taken`, g.name); groups.set(key(g.name.text), g.members.map(m => find(ruleTable, m, 'rule')).filter(i => i >= 0)); }
  const n = rules.length, beats = Array.from({ length: n }, () => new Uint8Array(n)), orders = [];
  const both = new Map([...ruleTable, ...of('group').map(g => [key(g.name.text), { ...g.name, index: -1 }])]);
  for (const o of of('order')) {
    const tiers = o.tiers.map(t => t.flatMap(x => groups.get(key(x.text)) ?? [find(both, x, 'rule')]).filter(i => i >= 0 && i < n)), pairs = [];
    for (let i = 0; i + 1 < tiers.length; i++) for (const a of tiers[i]) for (const b of tiers[i + 1]) { if (a === b) error('N206', `"${rules[a].name}" cannot beat itself`, o); else { pairs.push([a, b]); beats[a][b] = 1; } }
    orders.push({ node: o, pairs, tiers });
  }
  const direct = beats.map(r => r.slice());
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (beats[i][k]) for (let j = 0; j < n; j++) if (beats[k][j]) beats[i][j] = 1;
  const loop = beats.findIndex((r, i) => r[i]);
  if (loop >= 0) {
    const path = cycle(direct, loop), used = orders.find(o => o.pairs.some(([a, b]) => a === path.at(-2) && b === path.at(-1))) ?? orders.at(-1);
    error('N206', `The order goes in a circle: ${path.map(i => rules[i].name).join(' beats ')}`, used.node, { notes: ['Remove one of these lines.'] });
  }
  const expects = of('expect').map(e => {
    const w = { ...e.what, node: e }; if (w.home) w.homeIndex = find(homes, w.home, 'home'); if (w.child) w.childIndex = find(children, w.child, 'child');
    if (w.day) { w.at = compileDay(w.day); w.time ??= 720; } if (w.type === 'where') w.time ??= 720; return w;
  });
  const notes = of('note').map(n => ({ day: n.date.day, text: n.text })).sort((a, b) => a.day - b.day);
  for (const n of of('note')) if (n.date.day < from || n.date.day >= until) out.push(diag('N411', 'note', `The note on ${longDate(n.date.day)} is outside the plan`, n, { notes: [`The plan runs from ${longDate(from)} to ${longDate(until - 1)}. The note is kept, but no page of the plan shows it.`] }));
  const model = { plan: only('plan')?.name ?? 'Untitled plan', homes: [...homes.values()].map(h => h.text), children: kids.length ? kids : [{ name: 'The child', born: null }], from: from * DAY, until: until * DAY, exchange: exchange ?? 1080, usually, rules, beats, orders, expects, notes, ast, groups: of('group').map(g => ({ name: g.name.text, members: groups.get(key(g.name.text)) ?? [] })) };
  return { model, diagnostics: out };
}
function cycle(edges, start) {
  const from = new Map([[start, -1]]), queue = [start];
  while (queue.length) { const a = queue.shift(); for (let b = 0; b < edges.length; b++) if (edges[a][b]) { if (b === start) { const path = [b]; for (let x = a; x !== -1; x = from.get(x)) path.unshift(x); return path; } if (!from.has(b)) { from.set(b, a); queue.push(b); } } }
  return [start, start];
}
export const list = (names, word = 'and') => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${word} ${names.at(-1)}`);
