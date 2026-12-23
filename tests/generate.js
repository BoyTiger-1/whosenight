// Random plans for the property tests. Everything comes from one seed.
import { HOLIDAYS, WEEKDAYS, SHORT_MONTHS, MONTHS, isoDate, dayOf, daysIn } from '../src/index.js';
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NAMES = ['Weekends', '2-2-3', 'Winter break', "Nana's week", 'Été', 'School run', 'July', 'Birthday', 'Long weekend', 'Trip', 'Term time', 'Easter visit'];
export function randomPlan(r) {
  const int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = l => l[int(0, l.length - 1)], some = p => r() < p, pad = n => String(n).padStart(2, '0');
  const time = () => (some(.5) ? '' : ` ${pad(int(0, 23))}:${pick(['00', '30', '15'])}`), homes = some(.75) ? ['Ana', 'Ben'] : ['Ana', 'Ben', 'Grandma Jo'], kids = some(.6) ? ['Maya'] : ['Maya', 'Leo'], y0 = int(2024, 2034), date = () => { const y = int(y0 - 1, y0 + 4), m = int(1, 12); return isoDate(dayOf(y, m, int(1, daysIn(y, m)))); };
  const day = (depth = 0) => { const k = int(0, depth > 1 ? 2 : 4); return k === 0 ? `${pick(SHORT_MONTHS)} ${int(1, 28)}` : k === 1 ? `${pick(['1st', '2nd', '3rd', '4th', 'last'])} ${pick(WEEKDAYS)} of ${pick(MONTHS)}` : k === 2 ? pick([...Object.keys(HOLIDAYS), "Maya's birthday"]) : k === 3 ? `${pick(WEEKDAYS)} ${pick(['before', 'after'])} ${day(depth + 1)}` : depth ? pick(Object.keys(HOLIDAYS)) : `${day(2)} ${pick(['+', '-'])} ${int(1, 12)} days`; };
  const turn = () => (some(.2) ? `${pick(homes)} then ${pick(homes)}` : pick(homes)), who = () => (homes.length === 2 && some(.1) ? 'the other home' : some(.5) ? turn() : some(.8) ? `${turn()} in even years, ${turn()} in odd years` : `${turn()} in ${pick(['even', 'odd'])} years`);
  const out = [`plan "Plan ${int(1, 99)}"`, `homes ${homes.join(', ')}`, ...kids.map(k => `child ${k} born ${int(2015, 2023)}-${pad(int(1, 12))}-${pad(int(1, 28))}`), `from ${isoDate(dayOf(y0, int(1, 12), int(1, 28)))} until ${some(.3) ? `${y0 + int(2, 8)}-0${int(1, 9)}-15` : 'Maya is 18'}`, `exchange at ${pad(int(7, 20))}:00`];
  if (some(.9)) out.push(`usually ${pick(homes)}`);
  const names = [...NAMES].sort(() => r() - .5).slice(0, int(1, 7)), listed = some(.4); if (listed) { out.push('', 'dates Spring break'); for (let y = y0; y < y0 + int(1, 5); y++) out.push(`  ${y}-04-${pad(int(1, 9))}${time()} to ${y}-04-${pad(int(11, 19))}${time()}`); }
  const season = some(.35); if (season) out.push('', `season Summer from ${pick(['Jun', 'Jul'])} ${int(1, 28)} to Aug ${int(1, 30)}`);
  for (const n of names) {
    out.push('', `rule ${n}`); const k = int(0, 9), wd = () => pick(WEEKDAYS);
    if (k === 0) out.push(`  rotate ${Array.from({ length: int(2, 6) }, () => `${pick(homes)} ${int(1, 9)}`).join(', ')}`, `  counting from ${date()}`); else {
      out.push(`  with ${who()}`);
      if (k <= 2) out.push(`  every week from ${wd()}${time()} to ${wd()}${time()}`); else if (k <= 4) out.push(`  every ${int(2, 5)} weeks from ${wd()}${time()} to ${wd()}${time()}`, `  counting from ${date()}`); else if (k === 5) out.push(`  every month from ${pick(['1st', '1st, 3rd, 5th', '2nd, 4th', 'last', '5th'])} ${wd()}${time()} to ${wd()}${time()}`); else if (k === 6 && (listed || season)) out.push(`  every ${listed ? 'Spring break' : 'Summer'}`); else if (k === 7) { const y = int(y0, y0 + 3); out.push(`  once from ${y}-0${int(1, 5)}-10${time()} to ${y}-0${int(6, 9)}-02${time()}`); } else out.push(`  every year from ${day()}${time()} to ${day()}${time()}`);
    }
    if (season && some(.4)) out.push(`  ${pick(['during', 'outside'])} Summer`);
    if (kids.length > 1 && some(.25)) out.push(`  for ${pick(kids)}`); if (some(.1)) out.push('  because it was agreed');
  }
  if (names.length > 1) { out.push(''); if (some(.7)) out.push(names.join(' beats ')); else for (let i = 0; i < int(1, 3); i++) { const a = int(0, names.length - 2); out.push(`${names[a]} beats ${names[int(a + 1, names.length - 1)]}`); } }
  if (some(.2)) out.push(`note ${date()} ${pick(['Dentist at 15:30', 'Violin beats football', 'Bring "both" bags', 'Every week from now, 100%'])}`);
  if (some(.5)) out.push(pick(['expect Christmas Day alternates', 'expect Ana has at least 40% of nights each year', 'expect at most 9 nights in a row away from Ben', 'expect at most 4 handovers each week', 'expect handovers between 07:00 and 20:00', "expect Ana has Mother's Day every year", 'expect children together']));
  return `${out.join('\n')}\n`;
}
/** Break a text at random: cut, repeat, swap, insert odd characters. */
export function damage(s, r) {
  const at = () => Math.floor(r() * (s.length + 1)), junk = ['"', '#', '\n', '\t', '’', '💥', '\u0000', '-', ',', ' beats ', '%', '99999999999', '2027-13-45', '25:99', 'rule', '\n  every ', '\r\n', 'constructor', '__proto__', 'toString'];
  for (let k = 1 + Math.floor(r() * 5); k > 0; k--) { const a = at(), b = Math.min(s.length, a + Math.floor(r() * 25)); s = [() => s.slice(0, a) + s.slice(b), () => s.slice(0, a) + junk[Math.floor(r() * junk.length)] + s.slice(a), () => s.slice(0, b) + s.slice(a, b) + s.slice(b), () => { const l = s.split('\n'), i = Math.floor(r() * l.length), j = Math.floor(r() * l.length); [l[i], l[j]] = [l[j], l[i]]; return l.join('\n'); }][Math.floor(r() * 4)](); }
  return s;
}
