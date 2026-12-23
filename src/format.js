// The formatter. One spelling for everything, comments kept, bad lines left alone.
import { WEEKDAYS, SHORT_MONTHS, MONTHS, isoDate } from './calendar.js';
import { parse } from './parser.js';
import { quote, quoteRule } from './check.js';

const time = t => (t === null || t === undefined ? '' : ` ${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
const ordinal = n => (n === -1 ? 'last' : `${n}${['', 'st', 'nd', 'rd'][n] ?? 'th'}`);
const q = n => quote(n.text), names = l => l.map(q).join(', '), qr = n => quoteRule(n.text), rules = l => l.map(qr).join(', ');

export function dayText(d) {
  switch (d.type) {
    case 'fixed': return `${SHORT_MONTHS[d.month - 1]} ${d.day}`;
    case 'nth': return `${ordinal(d.n)} ${WEEKDAYS[d.weekday]} of ${MONTHS[d.month - 1]}`;
    case 'near': return `${WEEKDAYS[d.weekday]} ${d.side} ${dayText(d.base)}`;
    case 'shift': return `${dayText(d.base)} ${d.by < 0 ? '-' : '+'} ${Math.abs(d.by)} ${Math.abs(d.by) === 1 ? 'day' : 'days'}`;
    default: return dayQuote(d.name);
  }
}
// "Labor Day" needs no quotes. A name that the day grammar would cut short does.
const dayQuote = n => (/^[\p{L}][\p{L}\p{M}'’. ]*$/u.test(n) && !/^(last|first|second|third|fourth|fifth)\b/i.test(n) && !/(^|\s)(before|after|to|at|every|in|alternates|noon|midnight)(\s|$)/i.test(n) ? n : `"${n}"`);
export function turnsText(t) { return t.type === 'other' ? 'the other home' : t.list.map(x => x.homes.map(q).join(' then ') + (x.years === 'every' ? '' : ` in ${x.years} years`)).join(', '); }
export function whenText(w) {
  const wd = s => `${WEEKDAYS[s.weekday]}${time(s.time)}`, yd = s => `${dayText(s.day)}${time(s.time)}`, dt = s => `${isoDate(s.date.day)}${time(s.time)}`;
  switch (w.type) {
    case 'weekly': return `every ${w.weeks === 1 ? 'week' : `${w.weeks} weeks`} from ${wd(w.from)} to ${wd(w.to)}`;
    case 'monthly': return `every month from ${w.nths.map(ordinal).join(', ')} ${wd(w.from)} to ${wd(w.to)}`;
    case 'yearly': return `every year from ${yd(w.from)} to ${yd(w.to)}`;
    case 'once': return `once from ${dt(w.from)} to ${dt(w.to)}`;
    case 'rotate': return `rotate ${w.steps.map(s => `${q(s.home)} ${s.nights}`).join(', ')}`;
    default: return `every ${qr(w.name)}`;
  }
}
function expectText(e) {
  switch (e.type) {
    case 'together': return 'children together';
    case 'hours': return `handovers between${time(e.from)} and${time(e.to)}`;
    case 'handovers': return `at most ${e.max} handovers each week`;
    case 'away': return `at most ${e.max} nights in a row away from ${q(e.home)}`;
    case 'alternates': return `${dayText(e.day)}${time(e.time)} alternates`;
    case 'where': return `${q(e.child)} is with ${q(e.home)} on ${isoDate(e.date.day)}${time(e.time)}`;
    case 'share': return `${q(e.home)} has at ${e.least ? 'least' : 'most'} ${e.amount}${e.percent ? '% of' : ''} nights each year`;
    default: return `${q(e.home)} has ${dayText(e.day)}${time(e.time)} ${e.years === 'every' ? 'every year' : `in ${e.years} years`}`;
  }
}
const text = s => (/["#]/.test(s) || /^\s|\s$/.test(s) ? s.replace(/["#]/g, '') : s);
export function lineText(n) {
  switch (n.type) {
    case 'plan': return `plan "${text(n.name)}"`;
    case 'homes': return `homes ${names(n.names)}`;
    case 'child': return `child ${q(n.name)}${n.born ? ` born ${isoDate(n.born.day)}` : ''}`;
    case 'period': return `from ${isoDate(n.from.day)} until ${n.until ? isoDate(n.until.day) : `${q(n.child)} is ${n.age}`}`;
    case 'exchange': return `exchange at${time(n.time)}`;
    case 'usually': return `usually ${q(n.home)}`;
    case 'day': return `day ${q(n.name)} is ${dayText(n.day)}`;
    case 'dates': return `dates ${qr(n.name)}`;
    case 'season': return `season ${qr(n.name)} from ${dayText(n.from.day)}${time(n.from.time)} to ${dayText(n.to.day)}${time(n.to.time)}`;
    case 'entry': return `  ${isoDate(n.from.day)}${time(n.fromTime)} to ${isoDate(n.to.day)}${time(n.toTime)}`;
    case 'rule': return `rule ${qr(n.name)}`;
    case 'group': return `group ${qr(n.name)} is ${rules(n.members)}`;
    case 'order': return n.tiers.map(rules).reduce((a, b, i) => `${a} ${n.tiers[i - 1].length > 1 ? 'beat' : n.verbs[i - 1]} ${b}`);
    case 'note': return `note ${isoDate(n.date.day)} ${text(n.text)}`;
    case 'expect': return `expect ${expectText(n.what)}`;
    default: switch (n.word) {
      case 'with': return `  with ${turnsText(n.turns)}`;
      case 'counting': return `  counting from ${isoDate(n.counting.day)}`;
      case 'during': case 'outside': return `  ${n.word} ${qr(n.season)}`;
      case 'for': return `  for ${names(n.children)}`;
      case 'because': return `  because ${text(n.because)}`;
      default: return `  ${whenText(n.when)}`;
    }
  }
}
const BLOCK = new Set(['rule', 'dates']);
export function format(source) {
  const { lines } = parse(source), out = []; let blank = true, block = false, last = null, comment = false;
  for (const l of lines) {
    if (l.blank) { if (!blank) out.push(''); blank = true; comment = false; continue; }
    const n = l.node, inside = n && ['clause', 'entry'].includes(n.type);
    if (n && !inside) block = BLOCK.has(n.type);
    let s = n ? lineText(n) : l.bad ? l.text.trimEnd() : `${/^\s/.test(l.text) && block ? '  ' : ''}${l.comment.text}`;
    if (n && l.comment) s += `  ${l.comment.text}`;
    if (n && !blank && !inside && !comment && (BLOCK.has(n.type) || (last && ['clause', 'entry'].includes(last.type)))) out.push('');
    out.push(s); blank = false; comment = !n && !l.bad; if (n) last = n;
  }
  while (out.length && !out.at(-1)) out.pop();
  return out.length ? `${out.join('\n')}\n` : '';
}
