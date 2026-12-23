// Source text to syntax tree. The language is line based: every statement is
// one line, and the lines that follow `rule` or `dates` belong to it. That
// keeps recovery simple. A bad line gives one error and the next line is
// parsed as if nothing had happened.
import { WEEKDAYS, MONTHS, SHORT_MONTHS, daysIn, dayOf, LISTED_DAYS } from './calendar.js';
import { diag, closest } from './diagnostics.js';

const STATEMENTS = ['plan', 'homes', 'child', 'from', 'exchange', 'usually', 'day', 'dates', 'season', 'rule', 'group', 'expect', 'note'];
const CLAUSES = ['with', 'every', 'once', 'rotate', 'counting', 'during', 'outside', 'for', 'because'];
const COUNT_WORDS = { __proto__: null, first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
const TOKEN = /(\d{4}-\d{1,2}-\d{1,2})|(\d{1,4}[/.]\d{1,2}[/.]\d{2,4})|(\d{1,2}:\d{2}(?:\s?[ap]m\b)?)|(\d{1,2}\s?[ap]m\b)|(\d+(?:st|nd|rd|th)\b)|(\d+)|"([^"]*)"|([\p{L}_][\p{L}\p{M}\p{N}_'’.]*(?:-[\p{L}\p{N}][\p{L}\p{M}\p{N}_'’.]*)*)|([-+,%])|(\S)/giu;
const KINDS = ['', 'date', 'slashdate', 'time', 'ampm', 'ordinal', 'number', 'string', 'word', 'sign', 'other'];

/** Tokens of one line. Never throws: unknown characters become `other`. */
export function lex(text, offset = 0) {
  const tokens = []; let m; TOKEN.lastIndex = 0;
  const cut = commentStart(text), body = text.slice(0, cut);
  while ((m = TOKEN.exec(body))) {
    let k = 1; while (m[k] === undefined) k++;
    let kind = KINDS[k]; if (kind === 'time' && /[ap]m$/i.test(m[0])) kind = 'ampm';
    tokens.push({ kind, text: m[0], value: kind === 'string' ? m[k] : m[0], start: offset + m.index, end: offset + m.index + m[0].length });
  }
  return { tokens, comment: cut < text.length ? { start: offset + cut, end: offset + text.length, text: text.slice(cut).trim() } : null };
}
function commentStart(text) {
  let quoted = false;
  for (let i = 0; i < text.length; i++) { if (text[i] === '"') quoted = !quoted; else if (text[i] === '#' && !quoted) return i; }
  return text.length;
}

class Problem extends Error { constructor(d) { super(d.message); this.diagnostic = d; } }
const fail = (code, message, span, extra) => { throw new Problem(diag(code, 'error', message, span, extra)); };

/** Reads one line of tokens. */
class Line {
  constructor(source, tokens, end) { this.source = source; this.tokens = tokens; this.i = 0; this.endOffset = end; }
  get done() { return this.i >= this.tokens.length; }
  peek(n = 0) { return this.tokens[this.i + n]; }
  is(...words) { const t = this.peek(); return !!t && t.kind === 'word' && words.includes(t.text.toLowerCase()); }
  sign(s) { const t = this.peek(); return !!t && t.kind === 'sign' && t.text === s; }
  take(...words) { if (!this.is(...words)) return false; this.i++; return true; }
  takeSign(s) { if (!this.sign(s)) return false; this.i++; return true; }
  here() { const t = this.peek(); return t ?? { start: this.endOffset, end: this.endOffset + 1 }; }
  found() { const t = this.peek(); return t ? `found "${t.text}"` : 'the line ends here'; }
  expect(word, why = '') { if (!this.take(word)) fail('N102', `Expected "${word}"${why ? ` ${why}` : ''}, but ${this.found()}`, this.here()); }
  finish() { if (!this.done) fail('N102', `The line should end before "${this.peek().text}"`, { start: this.peek().start, end: this.tokens.at(-1).end }); }

  /** A name: quoted, or every word up to one of the stop words. Keeps the spelling. */
  name(what, stops = []) {
    const first = this.peek();
    if (!first) fail('N102', `Expected ${what}, but the line ends here`, this.here());
    if (first.kind === 'string') { this.i++; if (!first.value.trim()) fail('N102', `Expected ${what}, but the quotes are empty`, first); return { text: tidy(first.value), start: first.start, end: first.end, quoted: true }; }
    let last = null;
    while (!this.done) {
      const t = this.peek();
      if (t.kind === 'string' || t.kind === 'other' || (t.kind === 'sign' && t.text !== '-')) break;
      if (t.kind === 'word' && stops.includes(t.text.toLowerCase())) break;
      last = t; this.i++;
    }
    if (!last) fail('N102', `Expected ${what}, but ${this.found()}`, this.here());
    return { text: tidy(this.source.slice(first.start, last.end)), start: first.start, end: last.end };
  }
  names(what, stops) { const out = [this.name(what, stops)]; while (this.takeSign(',') || this.take('and')) out.push(this.name(what, stops)); return out; }

  date(what = 'a date like 2027-01-04') {
    const t = this.peek();
    if (t?.kind === 'slashdate') {
      const [a, b, y] = t.text.split(/[/.]/).map(Number), fixes = [];
      const add = (m, d) => { if (y > 999 && m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m)) { const s = iso(y, m, d); if (!fixes.some(f => f.edits[0].text === s)) fixes.push({ title: `${s} (${d} ${MONTHS[m - 1]})`, edits: [{ start: t.start, end: t.end, text: s }] }); } };
      add(a, b); add(b, a);
      fail('N103', fixes.length > 1 ? `"${t.text}" can be read as two different days` : 'Dates are written year-month-day, like 2027-04-05', t, { fixes });
    }
    if (t?.kind !== 'date') fail('N102', `Expected ${what}, but ${this.found()}`, this.here());
    this.i++;
    const [y, m, d] = t.text.split('-').map(Number);
    if (y < 1900 || y > 2200) fail('N105', `Year ${y} is outside 1900 to 2200`, t);
    if (m < 1 || m > 12 || d < 1 || d > daysIn(y, m)) fail('N105', m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${y} has ${daysIn(y, m)} days` : `There is no month ${m}`, t);
    return { day: dayOf(y, m, d), start: t.start, end: t.end };
  }
  /** Optional time of day, in minutes. 24:00 is the end of the day. */
  time(required = false) {
    this.take('at');
    const t = this.peek();
    if (t?.kind === 'ampm') {
      const m = /^(\d{1,2})(?::(\d{2}))?\s?([ap])m$/i.exec(t.text), h = (+m[1] % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0), s = `${String(h).padStart(2, '0')}:${m[2] ?? '00'}`;
      fail('N104', 'Times use the 24 hour clock', t, { fixes: [{ title: s, edits: [{ start: t.start, end: t.end, text: s }] }] });
    }
    if (this.is('noon')) { this.i++; return 720; }
    if (this.is('midnight')) fail('N104', '"Midnight" can mean the start or the end of the day', t, { fixes: [{ title: '00:00, the start of the day', edits: [{ start: t.start, end: t.end, text: '00:00' }] }, { title: '24:00, the end of the day', edits: [{ start: t.start, end: t.end, text: '24:00' }] }] });
    if (t?.kind !== 'time') { if (required) fail('N102', `Expected a time like 18:00, but ${this.found()}`, this.here()); return null; }
    this.i++;
    const [h, m] = t.text.split(':').map(Number);
    if (h > 24 || m > 59 || (h === 24 && m)) fail('N104', `${t.text} is not a time of day`, t);
    return h * 60 + m;
  }
  number(what) { const t = this.peek(); if (t?.kind !== 'number') fail('N102', `Expected ${what}, but ${this.found()}`, this.here()); this.i++; return { value: Number(t.text), start: t.start, end: t.end }; }

  weekday(required = true) {
    const t = this.peek(), w = t?.kind === 'word' && t.text.toLowerCase();
    const i = w ? WEEKDAYS.findIndex(d => d.toLowerCase() === w || (w.length >= 3 && d.toLowerCase().startsWith(w.replace(/\.$/, '')))) : -1;
    if (i < 0) {
      if (!required) return null;
      if (w === 'weekend' || w === 'weekends') fail('N102', 'Name the days, so nobody has to guess when a weekend starts: "from Friday to Sunday"', t);
      const near = w && closest(w, WEEKDAYS);
      fail('N102', `Expected a day of the week, but ${this.found()}`, this.here(), near ? { fixes: [replace(t, near)] } : {});
    }
    this.i++; return i;
  }
  ordinal(required = true) {
    const t = this.peek(), w = t?.kind === 'word' && t.text.toLowerCase();
    let n = null;
    if (t?.kind === 'ordinal') n = parseInt(t.text, 10); else if (w === 'last') n = -1; else if (w in COUNT_WORDS) n = COUNT_WORDS[w];
    if (n === null) { if (required) fail('N102', `Expected 1st, 2nd, 3rd, 4th, 5th or last, but ${this.found()}`, this.here()); return null; }
    if (n > 5 || n === 0) fail('N102', 'A month never has more than five of the same weekday', t);
    this.i++; return n;
  }

  /** A day of the year: "Dec 24", "4th Thursday of November", "Friday before Memorial Day", "Easter + 1 day". */
  yearDay(stops) {
    const start = this.here().start; let node;
    const t = this.peek(), next = this.peek(1), month = t?.kind === 'word' ? monthOf(t.text) : -1;
    if (month > 0 && next?.kind === 'number') {
      this.i += 2; const d = +next.text;
      if (d < 1 || d > daysIn(2028, month)) fail('N105', `${MONTHS[month - 1]} has ${daysIn(2028, month)} days`, { start: t.start, end: next.end });
      node = { type: 'fixed', month, day: d };
    } else if (t?.kind === 'number' && next?.kind === 'word' && monthOf(next.text) > 0) {
      const s = `${SHORT_MONTHS[monthOf(next.text) - 1]} ${t.text}`; fail('N102', 'The month comes first', { start: t.start, end: next.end }, { fixes: [{ title: s, edits: [{ start: t.start, end: next.end, text: s }] }] });
    } else if (t?.kind === 'ordinal' || (t?.kind === 'word' && (t.text.toLowerCase() === 'last' || t.text.toLowerCase() in COUNT_WORDS))) {
      const n = this.ordinal(), wd = this.weekday(); this.expect('of', 'and a month');
      const m = this.peek(), mo = m?.kind === 'word' ? monthOf(m.text) : -1; if (mo < 1) fail('N102', `Expected a month, but ${this.found()}`, this.here());
      this.i++; node = { type: 'nth', n, weekday: wd, month: mo };
    } else if (next?.kind === 'word' && ['before', 'after'].includes(next.text.toLowerCase()) && this.weekday(false) !== null) {
      this.i--; const wd = this.weekday(), side = this.peek().text.toLowerCase(); this.i++;
      node = { type: 'near', weekday: wd, side, base: this.yearDay(stops) };
    } else {
      const n = this.dayName(stops); node = { type: 'named', name: n.text, start: n.start, end: n.end };
    }
    node.start ??= start;
    if ((this.sign('+') || this.sign('-')) && this.peek(1)?.kind === 'number') {
      const s = this.peek().text === '-' ? -1 : 1; this.i++; const n = this.number('a number of days').value;
      const w = this.take('week', 'weeks'); if (!w && !this.take('day', 'days')) fail('N102', `Expected "days" or "weeks", but ${this.found()}`, this.here());
      node = { type: 'shift', by: s * n * (w ? 7 : 1), base: node, start };
    }
    node.end = this.tokens[this.i - 1].end; return node;
  }
  dayName(stops) {
    const first = this.peek(); if (!first) fail('N102', 'Expected a day like Dec 24 or Thanksgiving, but the line ends here', this.here());
    if (first.kind === 'string') { this.i++; return { text: tidy(first.value), start: first.start, end: first.end }; }
    let last = null;
    while (!this.done) { const t = this.peek(); if (t.kind !== 'word' || stops.includes(t.text.toLowerCase())) break; last = t; this.i++; }
    if (!last) fail('N102', `Expected a day like Dec 24 or Thanksgiving, but ${this.found()}`, this.here());
    return { text: tidy(this.source.slice(first.start, last.end)), start: first.start, end: last.end };
  }
}
const tidy = s => s.trim().replace(/\s+/g, ' ').replace(/’/g, "'").replace(/ - /g, ' - ');
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const monthOf = w => { w = w.toLowerCase().replace(/\.$/, ''); return w.length < 3 ? -1 : MONTHS.findIndex(m => m.toLowerCase() === w || m.slice(0, 3).toLowerCase() === w || (w === 'sept' && m === 'September')) + 1 || -1; };
const replace = (t, text) => ({ title: `Change "${t.text}" to "${text}"`, edits: [{ start: t.start, end: t.end, text }] });

function turns(l) {
  if (l.is('the') && l.peek(1)?.text.toLowerCase() === 'other') { l.i += 2; l.expect('home'); l.finish(); return { type: 'other' }; }
  const list = [], stops = ['then', 'in'];
  do {
    const homes = [l.name('a home', stops)]; if (l.take('then')) homes.push(l.name('a home', stops));
    if (l.is('then')) fail('N102', 'A stay can be split in two parts, not more', l.here());
    let years = 'every';
    if (l.take('in')) { const t = l.here(); if (l.take('even')) years = 'even'; else if (l.take('odd')) years = 'odd'; else fail('N102', `Expected "even years" or "odd years", but ${l.found()}`, t); if (!l.take('years')) l.expect('years'); }
    list.push({ homes, years });
  } while (l.takeSign(','));
  l.finish();
  const seen = list.map(t => t.years);
  if (seen.length > 1 && (seen.includes('every') || new Set(seen).size < seen.length)) fail('N102', 'Give one home for even years and one for odd years', { start: list[0].homes[0].start, end: l.tokens.at(-1).end });
  return { type: 'homes', list };
}

function every(l) {
  const span = l.here();
  if (l.is('even', 'odd') && ['week', 'weeks'].includes(l.peek(1)?.text.toLowerCase())) fail('N107', 'Even and odd week numbers do not always take turns', { start: span.start, end: l.peek(1).end }, { notes: ['2032 has 53 weeks. Week 53 and then week 1 are both odd, so one home gets two in a row.', 'Write "every 2 weeks" and add a "counting from" line with the first date.'], fixes: [{ title: 'every 2 weeks', edits: [{ start: span.start, end: l.peek(1).end, text: '2 weeks' }] }] });
  let weeks = 0;
  if (l.is('week') && l.peek(1)?.text.toLowerCase() === 'from') { l.i++; weeks = 1; } else if (l.is('other') && l.peek(1)?.text.toLowerCase() === 'week') { l.i += 2; weeks = 2; } else if (l.peek()?.kind === 'number' && ['week', 'weeks'].includes(l.peek(1)?.text.toLowerCase())) {
    weeks = l.number('').value; l.i++; if (weeks < 1 || weeks > 52) fail('N102', 'The number of weeks goes from 1 to 52', span);
  }
  if (weeks) {
    const { from, to } = stretch(l, x => ({ weekday: x.weekday() })); return { type: 'weekly', weeks, from, to };
  }
  if (l.is('weekend', 'weekends') || (l.is('other') && l.peek(1)?.text.toLowerCase() === 'weekend')) fail('N102', 'Name the days, so nobody has to guess when a weekend starts: "every 2 weeks from Friday to Sunday"', span);
  if (l.is('month') && l.peek(1)?.text.toLowerCase() === 'from') {
    l.i += 2; const nths = [];
    do { if (l.is('and')) l.i++; nths.push(l.ordinal()); } while (l.takeSign(',') || l.is('and'));
    if (l.is('weekend', 'weekends')) fail('N106', 'A "first weekend" can start on the Friday, the Saturday or the Sunday', l.here(), { notes: ['When the 1st is a Saturday, some people count that weekend and some do not.', 'Name the day that decides.'], fixes: [l.peek(1)?.text.toLowerCase() === 'to' ? 'Friday' : 'Friday to Sunday'].map(text => ({ title: `Change it to "${text}"`, edits: [{ start: l.here().start, end: l.here().end, text }] })) });
    const wd = l.weekday(), t1 = l.time(); l.expect('to', 'and the day the stay ends'); const w2 = l.weekday(), t2 = l.time(); l.finish();
    return { type: 'monthly', nths: [...new Set(nths)], from: { weekday: wd, time: t1 }, to: { weekday: w2, time: t2 } };
  }
  if (l.is('year') && l.peek(1)?.text.toLowerCase() === 'from') { l.i++; const { from, to } = stretch(l, x => ({ day: x.yearDay(['to', 'at', 'noon', 'midnight']) })); return { type: 'yearly', from, to }; }
  if (l.is('week', 'month', 'year')) { l.i++; l.expect('from', 'and the day the stay starts'); }
  const n = l.name('week, month, year or a list of dates'); l.finish(); return { type: 'listed', name: n };
}
function stretch(l, read) {
  l.expect('from', 'and the day the stay starts'); const from = { ...read(l), time: l.time() };
  l.expect('to', 'and the day the stay ends'); const to = { ...read(l), time: l.time() }; l.finish(); return { from, to };
}

const clauses = {
  with: l => ({ turns: turns(l) }),
  every: l => ({ when: every(l) }),
  once: l => ({ when: { type: 'once', ...stretch(l, x => ({ date: x.date() })) } }),
  rotate(l) {
    const steps = [];
    do {
      const home = nameThenNumber(l), n = l.number('a number of nights'); l.take('nights', 'night');
      if (n.value < 1 || n.value > 60) fail('N102', 'Each turn lasts 1 to 60 nights', n);
      steps.push({ home, nights: n.value });
    } while (l.takeSign(','));
    l.finish(); if (steps.length < 2) fail('N102', 'A rotation needs at least two turns: "rotate Ana 7, Ben 7"', l.here()); return { when: { type: 'rotate', steps } };
  },
  counting(l) { l.expect('from', 'and a date'); const d = l.date(); l.finish(); return { counting: d }; },
  during(l) { const n = l.name('a season or a list of dates'); l.finish(); return { season: n }; },
  outside(l) { const n = l.name('a season or a list of dates'); l.finish(); return { season: n }; },
  for(l) { const n = l.names('a child', ['and']); l.finish(); return { children: n }; },
  because(l) { const t = l.rest(); return { because: t }; },
};
Line.prototype.rest = function () { if (this.done) fail('N102', 'Expected some text, but the line ends here', this.here()); const s = this.peek().start, e = this.tokens.at(-1).end; this.i = this.tokens.length; const raw = this.source.slice(s, e); return tidy(/^"[^"]*"$/.test(raw) ? raw.slice(1, -1) : raw); };
function nameThenNumber(l) {
  const first = l.peek(); if (first?.kind === 'string') { l.i++; return { text: tidy(first.value), start: first.start, end: first.end }; }
  let last = null; while (!l.done && l.peek().kind === 'word') { last = l.peek(); l.i++; }
  if (!last) fail('N102', `Expected a home, but ${l.found()}`, l.here()); return { text: tidy(l.source.slice(first.start, last.end)), start: first.start, end: last.end };
}

function expectation(l) {
  const span = l.here();
  if (l.take('children')) { l.expect('together'); l.finish(); return { type: 'together' }; }
  if (l.take('handovers')) { l.expect('between'); const a = l.time(true); l.expect('and'); const b = l.time(true); l.finish(); if (b <= a) fail('N207', 'The second time has to be later than the first', span); return { type: 'hours', from: a, to: b }; }
  if (l.is('at') && l.peek(1)?.text.toLowerCase() === 'most') {
    l.i += 2; const n = l.number('a number').value;
    if (l.take('handovers', 'handover')) { l.expect('each'); l.expect('week'); l.finish(); return { type: 'handovers', max: n }; }
    if (!l.take('nights', 'night')) fail('N102', `Expected "nights in a row away from ..." or "handovers each week", but ${l.found()}`, l.here());
    l.expect('in'); l.expect('a'); l.expect('row'); l.expect('away'); l.expect('from'); const h = l.name('a home'); l.finish(); return { type: 'away', max: n, home: h };
  }
  const words = l.tokens.slice(l.i).map(t => (t.kind === 'word' ? t.text.toLowerCase() : ''));
  if (words.at(-1) === 'alternates') { const d = l.yearDay(['at', 'alternates', 'noon', 'midnight']), t = l.time(); l.expect('alternates'); l.finish(); return { type: 'alternates', day: d, time: t }; }
  const who = l.name('a home or a child', ['has', 'is']);
  if (l.take('is')) { l.expect('with'); const h = l.name('a home', ['on']); l.expect('on'); const d = l.date(), t = l.time(); l.finish(); return { type: 'where', child: who, home: h, date: d, time: t }; }
  l.expect('has');
  if (l.is('at')) {
    l.i++; const least = l.take('least'); if (!least) l.expect('most', 'or "least"');
    const n = l.number('a number'), pct = l.takeSign('%'); l.take('of'); if (!l.take('nights')) l.expect('nights'); l.expect('each'); l.expect('year'); l.finish();
    if (pct && n.value > 100) fail('N102', 'A share goes from 0% to 100%', n);
    return { type: 'share', home: who, least, amount: n.value, percent: pct };
  }
  const day = l.yearDay(['at', 'every', 'in', 'noon', 'midnight']), time = l.time(); let years = 'every';
  if (l.take('in')) { years = l.take('even') ? 'even' : l.take('odd') ? 'odd' : fail('N102', `Expected "even years" or "odd years", but ${l.found()}`, l.here()); l.expect('years'); } else { l.expect('every', 'year, or "in even years"'); l.expect('year'); }
  l.finish(); return { type: 'gets', home: who, day, time, years };
}

const statements = {
  plan: l => ({ type: 'plan', name: l.rest() }),
  homes(l) { const names = l.names('a home', ['and']); l.finish(); return { type: 'homes', names }; },
  child(l) { const name = l.name('a name', ['born']); let born = null; if (l.take('born')) born = l.date('a birth date like 2019-03-14'); l.finish(); return { type: 'child', name, born }; },
  from(l) {
    const from = l.date(); l.expect('until', 'and the day the plan ends'); if (['date', 'slashdate'].includes(l.peek()?.kind)) { const until = l.date(); l.finish(); return { type: 'period', from, until }; }
    const child = l.name('a date, or "Maya is 18"', ['is']); l.expect('is', 'and an age'); const age = l.number('an age'); l.finish(); if (age.value < 1 || age.value > 25) fail('N102', 'The age goes from 1 to 25', age); return { type: 'period', from, child, age: age.value };
  },
  exchange(l) { l.expect('at', 'and a time'); const time = l.time(true); l.finish(); return { type: 'exchange', time }; },
  usually(l) { const home = l.name('a home'); l.finish(); return { type: 'usually', home }; },
  day(l) { const name = l.name('a name', ['is']); l.expect('is', 'and a day of the year'); const day = l.yearDay(['noon', 'midnight', 'at']); l.finish(); return { type: 'day', name, day }; },
  dates(l) { const name = l.name('a name'); l.finish(); return { type: 'dates', name, entries: [] }; },
  season(l) { const name = l.name('a name', ['from']); const { from, to } = stretch(l, x => ({ day: x.yearDay(['to', 'at', 'noon', 'midnight']) })); return { type: 'season', name, from, to }; },
  rule(l) { const name = l.name('a name'); l.finish(); return { type: 'rule', name, clauses: [] }; },
  group(l) { const name = l.name('a name', ['is']); l.expect('is', 'and the rules in it'); const members = l.names('a rule', ['and']); l.finish(); return { type: 'group', name, members }; },
  expect: l => ({ type: 'expect', what: expectation(l) }),
  note(l) { const date = l.date(); return { type: 'note', date, text: l.rest() }; },
};
function order(l) {
  const tiers = [], verbs = [];
  do { tiers.push(l.names('a rule or a group', ['beats', 'beat', 'and'])); if (l.is('beats', 'beat')) verbs.push(l.peek().text.toLowerCase()); } while (l.take('beats', 'beat'));
  l.finish(); if (tiers.length < 2) fail('N102', 'Expected "beats"', l.here()); return { type: 'order', tiers, verbs };
}

/** Parse a whole plan. Always returns a tree, even for nonsense. */
export function parse(source) {
  const diagnostics = [], lines = []; let offset = 0, block = null;
  for (const raw of source.split('\n')) {
    const text = raw.replace(/\r$/, ''), { tokens, comment } = lex(text, offset), line = { node: null, comment, blank: !tokens.length && !comment, start: offset, end: offset + text.length, text };
    if (tokens.length) {
      const l = new Line(source, tokens, tokens.at(-1).end), first = tokens[0], word = first.kind === 'word' ? first.text.toLowerCase() : '';
      const indented = /^\s/.test(text), inRule = block?.type === 'rule', span = { start: first.start, end: tokens.at(-1).end };
      try {
        const isOrder = tokens.some((t, i) => i > 0 && t.kind === 'word' && /^beats?$/i.test(t.text)) && !['because', 'plan', 'expect', 'note'].includes(word);
        if (isOrder) { line.node = { ...order(l), ...span }; block = null; } else if (block?.type === 'dates' && ['date', 'slashdate'].includes(first.kind)) {
          const from = l.date(), t1 = l.time(); l.expect('to', 'and the last day'); const to = l.date(), t2 = l.time(); l.finish();
          line.node = { type: 'entry', from, to, fromTime: t1, toTime: t2, ...span }; block.entries.push(line.node);
        } else if (word in clauses && Object.hasOwn(clauses, word) && (inRule || !Object.hasOwn(statements, word))) {
          if (!inRule) fail('N101', `"${first.text}" belongs inside a rule. Start one with "rule" and a name`, first);
          l.i = 1; const key = word === 'every' || word === 'once' || word === 'rotate' ? 'when' : word, value = clauses[word](l);
          line.node = { type: 'clause', word, ...value, ...span };
          if (block.clauses.some(c => (['every', 'once', 'rotate'].includes(c.word) ? 'when' : c.word) === key)) fail('N102', key === 'when' ? 'A rule can say when only once. Make a second rule for the other times' : `This rule already has a "${word}" line`, span);
          block.clauses.push(line.node);
        } else if (Object.hasOwn(statements, word) || word === 'home') {
          if (word === 'home') fail('N102', 'Put all the homes on one line, like "homes Ana, Ben"', first, { fixes: [{ title: 'homes', edits: [{ start: first.start, end: first.end, text: 'homes' }] }] });
          l.i = 1; block = null; const node = statements[word](l); line.node = { ...node, ...span }; if (node.type === 'rule' || node.type === 'dates') block = line.node;
        } else unknownLine(l, first, word, inRule || (indented && !!block), block);
      } catch (e) {
        if (!(e instanceof Problem)) throw e;
        diagnostics.push(e.diagnostic); line.bad = true;
        // Keep the block open so the lines under a broken header are still read.
        if (!indented && (word === 'rule' || word === 'dates')) block = word === 'rule' ? { type: 'rule', broken: true, clauses: [] } : { type: 'dates', broken: true, entries: [] };
        if (inRule && block) block.broken = true;
      }
    }
    lines.push(line); offset += raw.length + 1;
  }
  return { source, lines, nodes: lines.filter(l => l.node && !['clause', 'entry'].includes(l.node.type)).map(l => l.node), diagnostics };
}
function unknownLine(l, first, word, inside, block) {
  if (first.kind === 'date' || first.kind === 'slashdate') fail('N101', 'A line of dates belongs under "dates" and a name', first);
  if (word === 'if' || word === 'when') fail('N101', `There is no "${word}". A rule says when it applies, and "beats" says which rule wins`, first);
  const options = inside && block?.type === 'rule' ? CLAUSES : inside ? STATEMENTS : [...STATEMENTS, ...CLAUSES], near = word && closest(word, options);
  fail('N101', near ? `"${first.text}" is not a word that starts a line. Did you mean "${near}"?` : `"${first.text}" does not start any kind of line`, first, {
    fixes: near ? [replace(first, near)] : [], notes: near ? [] : [inside && block?.type === 'rule' ? `Inside a rule, lines start with ${CLAUSES.join(', ')}.` : `Lines start with ${STATEMENTS.join(', ')}, or set an order: "Thanksgiving beats Weekends".`],
  });
}
export { STATEMENTS, CLAUSES, LISTED_DAYS };
