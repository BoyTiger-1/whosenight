// Every message the compiler can give, in one place, with the longer text that
// `whosenight explain N301` prints. A diagnostic is plain data:
//   { code, severity, message, start, end, notes[], related[], fixes[] }
// start/end are offsets into the source, so the CLI and the editor share them.

export const CODES = {
  N101: ['Line not understood', 'Every line starts with a keyword (plan, homes, child, from, exchange, usually, day, dates, rule, group, expect, note), or it sets an order, like "Thanksgiving beats Weekends". Lines inside a rule start with with, every, once, rotate, counting, for or because.'],
  N102: ['Something is missing or left over', 'The line starts well and then goes wrong. The message says what was expected at the marked place.'],
  N103: ['Date written in an unclear way', '04/05/2027 is April 5 in one country and 4 May in another. Dates are written year-month-day: 2027-04-05.'],
  N104: ['Time written in an unclear way', 'Times use the 24 hour clock: 18:00. "Midnight" is refused because "midnight on Friday" can mean the start or the end of Friday. Write 00:00 for the start of the day or 24:00 for its end.'],
  N105: ['No such date', 'The calendar has no such day, for example 30 February.'],
  N106: ['"First weekend" has two meanings', 'If a month begins on a Saturday or Sunday, is that the first weekend? Families and courts read it both ways. Name the day that decides: "every month from 1st Friday to Sunday".'],
  N107: ['Even and odd weeks do not take turns', 'Some years have 53 weeks. Week 53 is odd and so is week 1 after it, so the same home gets two weeks in a row and the pattern flips. Use "every 2 weeks" with "counting from".'],
  N201: ['Unknown name', 'The name was never introduced. The message suggests the closest one that was.'],
  N202: ['Name used twice', 'Two things share a name, so a later line that uses it could mean either one.'],
  N203: ['The plan is missing something', 'A plan needs at least two homes and a period: "from 2027-01-04 until 2035-06-30".'],
  N204: ['No starting point for a repeat', '"Every 2 weeks" does not say which weeks. "counting from" gives the first one.'],
  N205: ['No handover time', 'A stay has no time of day and the plan sets no usual one. Add "exchange at 18:00".'],
  N206: ['Order goes in a circle', 'A beats B, B beats C and C beats A. No rule can win.'],
  N207: ['A stay ends before it starts', 'The end has to be later than the start.'],
  N208: ['Dates overlap in one list', 'Two entries of the same list cover the same time.'],
  N209: ['Rule is unfinished', 'A rule needs a "with" line and one line that says when: every, once or rotate.'],
  N301: ['Two homes at once', 'Two rules send the child to different homes at the same time and the plan does not say which comes first. Add a line such as "Thanksgiving beats Weekends".'],
  N302: ['No home at all', 'For some time no rule applies. Add "usually", which names the home that applies when nothing else does.'],
  N401: ['Same home gets both halves of the holidays', 'Christmas is in one year and New Year\'s Day is in the next. If both go to the same home "in even years", that home gets Christmas 2028 and then, a week later, the other home\'s odd year begins. Depending on how the years are given, one home can end up with the whole winter and the other with none.'],
  N402: ['Rule never takes effect', 'The rule never happens during the plan, or something always beats it, or it never changes where the child is. It may be a mistake.'],
  N403: ['List runs out before the plan does', 'The dates in a list stop but the plan goes on. After the last date the rule quietly does nothing.'],
  N404: ['Very short stop', 'Two rules leave a small gap between them, so the child goes back for only an hour or two.'],
  N405: ['Cannot be split evenly', 'The stay has an odd number of nights, so one home gets one more. It can matter when the halves always fall the same way.'],
  N406: ['Counting date is on another day', 'The counting date is not the weekday that the stay starts on. The rule starts at the first such weekday on or after the date.'],
  N407: ['Handover late at night', 'A handover falls between 22:00 and 06:00.'],
  N408: ['Year is not clear', 'The stay runs over New Year. "In even years" goes by the named day in the "from" line, and readers often assume the other year.'],
  N409: ['Order that never matters', 'These rules never disagree at the same moment, so the line has no effect. It is harmless.'],
  N410: ['Only some years are covered', 'The rule says who it is with in even years but not in odd years, or the other way round. In the other years the ordinary schedule applies.'],
  N411: ['Note outside the plan', 'A "note" line writes something on one day. This day is before the plan starts or after it ends.'],
  N501: ['Expectation not met', 'An "expect" line is a promise the plan makes. The compiler checks it against every night and shows the first place it breaks.'],
};

export const diag = (code, severity, message, span, extra = {}) => ({ code, severity, message, start: span.start, end: Math.max(span.end, span.start + 1), notes: [], related: [], fixes: [], ...extra });

export function distance(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase();
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
export function closest(word, options) {
  let best = null, score = Infinity;
  for (const o of options) {
    const starts = word.length > 3 && o.toLowerCase().startsWith(word.toLowerCase());
    const d = starts ? 1 : distance(word, o);
    if (d < score) { score = d; best = o; }
  }
  return best && score <= Math.ceil(word.length / 3) ? best : null;
}

export function lineCol(source, offset) {
  const before = source.slice(0, offset), line = before.split('\n').length;
  return { line, col: offset - (before.lastIndexOf('\n') + 1) + 1 };
}

/** Plain or coloured text for the terminal. */
export function render(source, d, { file = 'plan.night', colour = false } = {}) {
  const c = (n, s) => (colour ? `\u001b[${n}m${s}\u001b[0m` : s);
  const tone = { error: 31, warning: 33, note: 36 }[d.severity], out = [];
  const { line, col } = lineCol(source, d.start);
  out.push(`${c(`1;${tone}`, `${d.severity} ${d.code}`)}${c(1, `: ${d.message}`)}`);
  const places = [{ start: d.start, end: d.end, label: '' }, ...d.related];
  const lines = source.split('\n'), width = Math.max(...places.map(p => String(lineCol(source, p.start).line).length));
  out.push(`${' '.repeat(width)} ${c(34, '╭─')} ${file}:${line}:${col}`);
  for (const p of places) {
    const at = lineCol(source, p.start), text = lines[at.line - 1] ?? '';
    const len = Math.max(1, Math.min(p.end, p.start + text.length - at.col + 1) - p.start);
    out.push(`${String(at.line).padStart(width)} ${c(34, '│')} ${text.replace(/\t/g, ' ')}`);
    out.push(`${' '.repeat(width)} ${c(34, '│')} ${' '.repeat(at.col - 1)}${c(tone, '^'.repeat(len))}${p.label ? ` ${c(tone, p.label)}` : ''}`);
  }
  for (const n of d.notes) out.push(`${' '.repeat(width)} ${c(34, '=')} ${n}`);
  for (const f of d.fixes) out.push(`${' '.repeat(width)} ${c(32, 'try')} ${f.title}`);
  return out.join('\n');
}

/** Apply the text edits of a fix. */
export function applyEdits(source, edits) {
  for (const e of [...edits].sort((a, b) => b.start - a.start)) source = source.slice(0, e.start) + e.text + source.slice(e.end);
  return source;
}
