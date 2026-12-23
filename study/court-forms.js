// What happens when published schedules are compiled. Writes app/src/data/forms.json.
// Run: node study/court-forms.js
import { readFileSync, writeFileSync } from 'node:fs';
import * as W from '../src/index.js';
const file = n => readFileSync(new URL(`../examples/${n}.night`, import.meta.url), 'utf8'), pad = n => String(n).padStart(2, '0'), out = {};
const clashes = p => p.diagnostics.filter(d => d.code === 'N301');

// 1. Nebraska form: for which birthdays does the form leave two answers?
const ne = file('nebraska-form'); const hit = [], pairs = {};
for (let k = 0; k < 365; k++) { const c = W.civil(W.dayOf(2019, 1, 1) + k), p = W.compile(ne.replace('born 2019-05-09', `born 2019-${pad(c.m)}-${pad(c.d)}`)), bad = clashes(p); if (!p.children) throw new Error('did not compile'); if (bad.length) { hit.push(`${pad(c.m)}-${pad(c.d)}`); for (const d of bad) { const k2 = d.rules.map(i => p.model.rules[i].name).join(' / '); pairs[k2] = (pairs[k2] ?? 0) + 1; } } }
out.childBirthday = { days: 365, clash: hit.length, first: hit[0], last: hit.at(-1), pairs };
const parent = (who, home) => { const hits = []; for (let k = 0; k < 365; k++) { const c = W.civil(W.dayOf(2019, 1, 1) + k), m = `${W.SHORT_MONTHS[c.m - 1]} ${c.d}`, p = W.compile(ne.replace('group Holidays is', `rule ${who}\n  with ${home}\n  every year from ${m} 09:00 to ${m} 20:00\n\ngroup Holidays is ${who},`)); if (clashes(p).some(d => d.rules.some(i => p.model.rules[i].name === who))) hits.push(m); } return { days: 365, clash: hits.length }; };
out.motherBirthday = parent("Mother birthday", 'Ana'); out.fatherBirthday = parent("Father birthday", 'Ben');

// 2. "New Year's Day, in odd years, from noon on December 27". Whose year?
const by27 = ne.replace("Holidays beat Weekends", "Holidays beat Weekends\nMother's Day beats Child's birthday"), byDay = by27.replace('from Dec 27 12:00', "from New Year's Day - 5 days 12:00"), a = W.compile(by27), b = W.compile(byDay); if (!a.ok || !b.ok) throw new Error('readings should compile');
const d = W.diff(a, b), winters = p => { const list = []; for (let y = 2027; y < 2036; y++) { let ben = 0, n = 0; for (let day = W.dayOf(y, 12, 24); day < W.dayOf(y + 1, 1, 3); day++) { n++; ben += p.children[0].nights[day - p.model.from / W.DAY] === 1; } list.push({ winter: y, ben, ana: n - ben }); } return list; };
out.newYear = { changed: d.changed, total: d.total, byDecember: winters(a), byNewYear: winters(b), warned: b.diagnostics.some(x => x.code === 'N401'), warnedA: a.diagnostics.some(x => x.code === 'N401') };

// 3. Mississippi: "the 1st Fri, Sat & Sun in the month constitutes the 1st Weekend".
let split = 0, months = 0; const next = []; for (let y = 2027; y < 2037; y++) for (let m = 1; m <= 12; m++) { months++; const [f, s, u] = [4, 5, 6].map(w => W.nthWeekday(y, m, w, 1)); if (!(s === f + 1 && u === f + 2)) { split++; if (next.length < 6) next.push(`${W.MONTHS[m - 1]} ${y}`); } }
out.firstWeekend = { months, split, next };

// 4. Years with 53 numbered weeks, when "odd weeks" come twice in a row.
out.longYears = []; for (let y = 2027; y <= 2050; y++) if (W.isoWeek(W.dayOf(y, 12, 28)).week === 53) out.longYears.push(y);

// 5. Texas compiles without errors, because the statute says what supersedes what.
const tx = W.compile(file('texas-standard')); out.texas = { ok: tx.ok, nights: tx.children[0].nights.length, warnings: tx.diagnostics.filter(x => x.severity === 'warning').length };
const loose = W.compile(file('texas-standard').replace(/^(Holidays|Birthday) beats? .*$/gm, '')); out.texas.withoutOrder = { clashes: clashes(loose).length };
writeFileSync(new URL('../app/src/data/forms.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`); console.log(JSON.stringify(out, null, 1));
