import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as W from '../src/index.js';
import { rng, randomPlan, damage } from './generate.js';
import { agree, survives, tidyKeepsMeaning, load } from './fuzz.js';

const dir = new URL('../examples/', import.meta.url), example = n => readFileSync(new URL(`${n}.night`, dir), 'utf8');
const HEAD = 'homes Ana, Ben\nchild Maya born 2019-03-14\nfrom 2027-01-04 until 2031-01-04\nexchange at 18:00\nusually Ana\n';
const plan = (body, head = HEAD) => W.compile(head + body), codes = p => p.diagnostics.map(d => d.code), has = (p, c) => assert.ok(codes(p).includes(c), `${c} not in ${codes(p)}`);
const none = p => assert.deepEqual(p.diagnostics.filter(d => d.severity === 'error').map(d => d.message), []);
const home = (p, at, c = 0) => { const t = W.parseIso(at), s = W.stateAt(p.model, c, t.day * W.DAY + (t.min ?? 1439)); return p.model.homes[s.home] ?? s.home; };
const fix = (p, i = 0) => { const d = p.diagnostics.find(x => x.fixes.length); return W.compile(W.applyEdits(p.source, d.fixes[i].edits)); };

test('calendar: matches JavaScript dates across 400 years', () => { for (let d = W.dayOf(1850, 1, 1); d < W.dayOf(2250, 1, 1); d += 3) { const x = new Date(d * 864e5), c = W.civil(d); assert.deepEqual([c.y, c.m, c.d], [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]); assert.equal(W.dayOf(c.y, c.m, c.d), d); assert.equal(W.weekday(d), (x.getUTCDay() + 6) % 7); } });
test('calendar: Easter and Orthodox Easter against published dates', () => {
  for (const [y, s] of [[2000, '04-23'], [2008, '03-23'], [2011, '04-24'], [2016, '03-27'], [2019, '04-21'], [2024, '03-31'], [2025, '04-20'], [2026, '04-05'], [2027, '03-28'], [2038, '04-25']]) assert.equal(W.isoDate(W.easter(y)), `${y}-${s}`);
  for (const [y, s] of [[2016, '05-01'], [2019, '04-28'], [2021, '05-02'], [2024, '05-05'], [2025, '04-20'], [2026, '04-12']]) assert.equal(W.isoDate(W.orthodoxEaster(y)), `${y}-${s}`);
});
test('calendar: Jewish holidays agree with the platform calendar', () => { const f = new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric', timeZone: 'UTC' }); for (let y = 1990; y < 2100; y++) for (const [g, s] of [[W.roshHashanah, '1 Tishri'], [W.passover, '15 Nisan'], [W.hanukkah, '25 Kislev']]) assert.equal(f.format(new Date(g(y) * 864e5)), s); });
test('calendar: nth weekdays, and months without a fifth one', () => { assert.equal(W.isoDate(W.HOLIDAYS.Thanksgiving(2028)), '2028-11-23'); assert.equal(W.isoDate(W.HOLIDAYS['Memorial Day'](2027)), '2027-05-31'); assert.equal(W.nthWeekday(2027, 2, 4, 5), null); });

test('every other weekend, checked against a hand count', () => {
  const p = plan('rule Weekends\n  with Ben\n  every 2 weeks from Friday to Sunday\n  counting from 2027-01-08\n'); none(p);
  for (const [d, h] of [['2027-01-07', 'Ana'], ['2027-01-08T17:59', 'Ana'], ['2027-01-08T18:00', 'Ben'], ['2027-01-09', 'Ben'], ['2027-01-10T17:59', 'Ben'], ['2027-01-10', 'Ana'], ['2027-01-15', 'Ana'], ['2027-01-22', 'Ben']]) assert.equal(home(p, d), h, d);
  let ben = 0; for (let t = Date.UTC(2027, 0, 8); t < Date.UTC(2031, 0, 4); t += 14 * 864e5) for (const k of [0, 1]) if (t + k * 864e5 < Date.UTC(2031, 0, 4)) ben++; assert.equal(W.totals(p).homes[1], ben);
});
test('rotation 2-2-3 repeats every 14 nights and splits them evenly', () => { const p = plan('rule R\n  rotate Ana 2, Ben 2, Ana 3, Ben 2, Ana 2, Ben 3\n  counting from 2027-01-04\n'); none(p); const n = [...p.children[0].nights]; assert.deepEqual(n.slice(0, 14), [0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1]); assert.ok(n.every((h, i) => h === n[i % 14])); });
test('monthly rules use the weekday that is named, even across a month end', () => { const p = plan('rule F\n  with Ben\n  every month from 1st, 5th Friday to Sunday\n'); none(p); assert.equal(home(p, '2027-04-30'), 'Ben'); assert.equal(home(p, '2027-05-01'), 'Ben'); assert.equal(home(p, '2027-05-07'), 'Ben'); assert.equal(home(p, '2027-05-14'), 'Ana'); });
test('even and odd years go by the named day', () => {
  const byDec = plan('rule NY\n  with Ben in odd years\n  every year from Dec 27 12:00 to Jan 3\n'), byJan = plan("rule NY\n  with Ben in odd years\n  every year from New Year's Day - 5 days 12:00 to Jan 3\n");
  assert.equal(home(byDec, '2027-12-30'), 'Ben'); assert.equal(home(byJan, '2027-12-30'), 'Ana'); assert.equal(home(byDec, '2028-12-30'), 'Ana'); assert.equal(home(byJan, '2028-12-30'), 'Ben');
});
test('a stay can be split in two halves', () => { const p = plan('rule July\n  with Ben then Ana in even years, Ana then Ben in odd years\n  every year from Jul 1 to Jul 31\n'); none(p); assert.equal(home(p, '2028-07-15'), 'Ben'); assert.equal(home(p, '2028-07-16'), 'Ana'); assert.equal(home(p, '2027-07-15'), 'Ana'); assert.equal(home(p, '2027-07-16'), 'Ben'); });
test('"the other home" flips whatever would have applied', () => { const p = plan("rule W\n  with Ben\n  every week from Friday to Sunday\nrule B\n  with the other home\n  every year from Maya's birthday 18:00 to Maya's birthday 20:00\nB beats W\n"); none(p); assert.equal(home(p, '2027-03-14T18:30'), 'Ben'); assert.equal(home(p, '2027-03-14T20:30'), 'Ana'); assert.equal(home(p, '2030-03-14T19:00'), 'Ben'); });
test('seasons limit a rule by when its stay starts', () => { const p = plan('season Summer from Jun 20 to Aug 25\nrule W\n  with Ben\n  every week from Friday to Sunday\n  outside Summer\n'); none(p); assert.equal(home(p, '2027-06-11'), 'Ben'); assert.equal(home(p, '2027-06-25'), 'Ana'); assert.equal(home(p, '2027-08-27'), 'Ben'); });
test('rules can be for one child', () => { const p = plan('child Leo born 2021-01-01\nrule W\n  with Ben\n  every week from Friday to Sunday\n  for Leo\nexpect children together\n'); assert.equal(home(p, '2027-01-08', 0), 'Ana'); assert.equal(home(p, '2027-01-08', 1), 'Ben'); has(p, 'N501'); });

test('two homes at once is an error with a date, both rules and working fixes', () => {
  const body = 'rule W\n  with Ben\n  every week from Friday to Sunday\nrule Christmas\n  with Ana\n  every year from Dec 24 to Dec 26\n', p = plan(body); has(p, 'N301'); const d = p.diagnostics.find(x => x.code === 'N301');
  assert.equal(W.isoMoment(d.when), '2027-12-24T18:00'); assert.equal(p.source.slice(d.start, d.end), 'Christmas'); assert.equal(d.fixes[0].title, 'Christmas beats W'); const q = fix(p); assert.ok(q.ok); assert.equal(home(q, '2027-12-24'), 'Ana'); assert.equal(home(fix(p, 1), '2027-12-24'), 'Ben');
});
test('rules that agree are not a conflict', () => none(plan('rule A\n  with Ben\n  every week from Friday to Sunday\nrule B\n  with Ben\n  every year from Dec 1 to Dec 30\n')));
test('order is transitive, and a circle is refused', () => { const r = n => `rule ${n}\n  with ${n === 'B' ? 'Ben' : 'Ana'}\n  every week from Friday to Sunday\n`; none(plan(`${r('A')}${r('B')}${r('C')}A beats C\nC beats B\n`)); const p = plan(`${r('A')}${r('B')}${r('C')}A beats B beats C\nC beats A\n`); has(p, 'N206'); assert.match(p.diagnostics[0].message, /A beats B beats C beats A|B beats C beats A beats B|C beats A beats B beats C/); });
test('a gap is an error, and "usually" fills it', () => { const p = plan('rule W\n  with Ben\n  every week from Friday to Sunday\n', HEAD.replace('usually Ana\n', '')); has(p, 'N302'); assert.ok(fix(p).ok); });

const messages = [
  ['rool W', 'N101'], ['if raining', 'N101'], ['rule W\n  with Ben\n  every year from 24 Dec to Dec 26', 'N102'], ['rule W\n  with Ben\n  every weekend', 'N102'], ['rule W\n  with Ben\n  once from 04/05/2027 to 2027-04-09', 'N103'], ['expect Christmas Day at 6pm alternates', 'N104'], ['rule W\n  with Ben\n  every week from Friday midnight to Sunday', 'N104'], ['rule W\n  with Ben\n  once from 2027-02-30 to 2027-03-02', 'N105'],
  ['rule W\n  with Ben\n  every month from 1st weekend', 'N106'], ['rule W\n  with Ben\n  every even week from Friday to Sunday', 'N107'], ['rule W\n  with Bne\n  every week from Friday to Sunday', 'N201'], ['rule W\n  with Ben\n  every year from Thanksgivng to Dec 1', 'N201'], ['rule W\n  with Ben\n  every year from Diwali to Dec 1', 'N201'], ['rule W\n  with Ben\n  every week from Friday to Sunday\nrule W\n  with Ben\n  every week from Monday to Tuesday', 'N202'],
  ['rule W\n  with Ben\n  every 2 weeks from Friday to Sunday', 'N204'], ['rule W\n  with Ben\n  once from 2027-05-02 to 2027-05-01', 'N207'], ['dates D\n  2027-05-01 to 2027-05-09\n  2027-05-05 to 2027-05-12\nrule W\n  with Ben\n  every D', 'N208'], ['rule W\n  with Ben', 'N209'], ['rule W\n  with Ben\n  every 2 weeks from Friday to Sunday\n  counting from 2027-01-05', 'N406'],
  ['rule W\n  with Ana\n  every week from Friday to Sunday', 'N402'], ['dates D\n  2027-05-01 to 2027-05-09\nrule W\n  with Ben\n  every D', 'N403'], ['rule W\n  with Ben\n  every week from Friday 23:00 to Sunday', 'N407'], ['rule W\n  with Ben in even years\n  every year from Dec 1 to Dec 5', 'N410'], ['rule W\n  with Ana then Ben\n  every year from Jul 1 to Jul 30', 'N405'],
  ['rule X\n  with Ben\n  every year from Easter to Apr 10', 'N208'], ['rule W\n  with Ben\n  every week from Friday to Sunday\nrule V\n  with Ben\n  every week from Monday to Tuesday\nW beats V', 'N409'],
];
for (const [body, code] of messages) test(`message ${code} for: ${body.split('\n').at(-1).trim()}`, () => has(plan(`${body}\n`), code));
test('missing parts of a plan', () => { has(W.compile(''), 'N203'); has(W.compile('homes Ana\nfrom 2027-01-01 until 2028-01-01\n'), 'N203'); has(plan('rule W\n  with Ben\n  every week from Friday to Sunday\n', HEAD.replace('exchange at 18:00\n', '')), 'N205'); });
test('every message has a longer explanation and every code is used', () => { const src = ['parser', 'resolve', 'check'].map(f => readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')).join(''); for (const c of Object.keys(W.CODES)) assert.ok(src.includes(`'${c}'`), c); for (const m of src.matchAll(/'(N\d{3})'/g)) assert.ok(W.CODES[m[1]], m[1]); });
test('a date with two readings offers both', () => { const p = plan('rule W\n  with Ben\n  once from 04/05/2027 to 2027-06-09\n'); assert.deepEqual(p.diagnostics[0].fixes.map(f => f.edits[0].text), ['2027-04-05', '2027-05-04']); });
test('one bad line gives one message, and later lines are still checked', () => { const p = plan('rule W\n  with Ben\n  every week from Fridya to Sunday\nrule V\n  with Cen\n  every week from Monday to Tuesday\n'); assert.deepEqual(codes(p), ['N102', 'N201']); });

const winter = y => `rule Christmas\n  with Ana in even years, Ben in odd years\n  every year from Dec 23 to Dec 26\nrule NY\n  with ${y}\n  every year from New Year's Day - 1 day to New Year's Day + 1 day\n`;
test('the winter trap: same home both times', () => { const p = plan(winter('Ana in odd years, Ben in even years')); has(p, 'N401'); const q = fix(p); assert.ok(!codes(q).includes('N401')); assert.equal(home(p, '2028-12-24'), home(p, '2029-01-01T10:00')); assert.notEqual(home(q, '2028-12-24'), home(q, '2029-01-01T10:00')); assert.ok(!codes(plan(winter('Ana in even years, Ben in odd years'))).includes('N401')); });
test('"because" turns the winter warning into a note', () => { const p = plan(winter('Ana in odd years, Ben in even years').replace(/\n$/, '\n  because we fly abroad\n')); assert.equal(p.diagnostics.find(d => d.code === 'N401').severity, 'note'); });
test('short stops are found', () => has(plan('rule A\n  with Ben\n  every week from Monday to Wednesday 16:00\nrule B\n  with Ben\n  every week from Wednesday to Friday\n'), 'N404'));

test('promises: each kind passes and fails', () => {
  const w = 'rule W\n  with Ben\n  every week from Friday to Sunday\nrule M\n  with Ana\n  every year from Mother\'s Day 09:00 to Mother\'s Day\nM beats W\n';
  for (const [line, ok] of [['Ben has at least 28% of nights each year', 1], ['Ben has at least 30% of nights each year', 0], ['Ben has at most 105 nights each year', 1], ['Ben has at most 100 nights each year', 0], ['at most 2 nights in a row away from Ana', 1], ['at most 1 nights in a row away from Ana', 0], ['at most 2 handovers each week', 1], ['at most 1 handovers each week', 0], ['handovers between 08:00 and 19:00', 1], ['handovers between 10:00 and 19:00', 0], ["Ana has Mother's Day every year", 1], ["Ben has Mother's Day in even years", 0], ['Christmas Day alternates', 0], ['Maya is with Ben on 2027-01-08 20:00', 1], ['Maya is with Ben on 2027-01-08 10:00', 0]]) { const p = plan(`${w}expect ${line}\n`); assert.equal(!codes(p).includes('N501'), !!ok, line); }
});

for (const f of readdirSync(dir).filter(f => f.endsWith('.night'))) test(`example ${f} compiles as expected and is tidy`, () => { const s = readFileSync(new URL(f, dir), 'utf8'), p = W.compile(s); assert.equal(p.ok, !['start-here.night', 'nebraska-form.night'].includes(f), p.diagnostics[0]?.message); assert.equal(W.format(s), s); });
test('the Nebraska form, read by New Year\'s Day, falls into the winter trap', () => { const s = example('nebraska-form'); assert.ok(!codes(W.compile(s)).includes('N401')); has(W.compile(s.replace('from Dec 27 12:00', "from New Year's Day - 5 days 12:00")), 'N401'); });

test('repair finds one line for the starter plan, and the result compiles', () => { const r = W.repair(example('start-here')); assert.equal(r.found[0].steps.length, 1); assert.ok(W.compile(r.found[0].source).ok); });
test('repair can satisfy a broken promise', () => { const p = `${HEAD}rule C\n  with Ana in even years, Ben in odd years\n  every year from Dec 23 to Dec 26\nexpect Maya is with Ben on 2028-12-25\n`, r = W.repair(p); assert.ok(r.found.length); assert.match(r.found[0].steps[0], /Swap/); assert.ok(W.compile(r.found[0].source).ok); });
test('diff counts the nights that move', () => { const a = plan('rule W\n  with Ben\n  every 2 weeks from Friday to Sunday\n  counting from 2027-01-08\n'), b = plan('rule W\n  with Ben\n  every 2 weeks from Friday to Sunday\n  counting from 2027-01-15\n'), d = W.diff(a, b); assert.equal(d.changed, a.children[0].nights.reduce((n, h, i) => n + (h !== b.children[0].nights[i]), 0)); assert.equal(d.runs[0].first, W.parseIso('2027-01-08').day); assert.equal(W.diff(a, a).changed, 0); });

test('generated JavaScript answers questions', async () => { const m = await load(W.toJS(W.compile(example('2-2-3')))); assert.deepEqual(m.children, ['Noor', 'Theo']); assert.equal(m.homeAt('2027-07-20', 'Theo'), 'Chris'); assert.equal(m.homeAt('2099-01-01'), null); assert.throws(() => m.homeAt('tomorrow')); assert.throws(() => W.toJS(W.compile(example('start-here')))); });
test('text in names cannot escape into generated code or files', async () => { const s = 'plan "*/ x"\nhomes "=SUM(1)", "b;c,d"\nfrom 2027-01-01 until 2027-03-01\nexchange at 18:00\nusually "=SUM(1)"\nrule "R ` ${x}"\n  with "b;c,d"\n  every week from Friday to Sunday\n', p = W.compile(s); assert.ok(p.ok, p.diagnostics[0]?.message); assert.deepEqual((await load(W.toJS(p))).homes, ['=SUM(1)', 'b;c,d']); assert.match(W.toCSV(p), /"'=SUM\(1\)"/); assert.match(W.toICS(p), /b\\;c\\,d/); });
test('iCalendar output is well formed', () => { const p = W.compile(example('grandma')), s = W.toICS(p), lines = s.split('\r\n'); assert.ok(lines.every(l => new TextEncoder().encode(l).length <= 75)); const b = s.match(/BEGIN:VEVENT/g).length; assert.equal(b, s.match(/END:VEVENT/g).length); assert.equal(b, W.visits(p.children[0].segments).length); assert.equal(new Set(s.match(/UID:.*/g)).size, b); assert.ok(W.toICS(p, { home: 2 }).match(/BEGIN:VEVENT/g).length < b); });
test('CSV and JSON cover every night', () => { const p = W.compile(example('rivera')); assert.equal(W.toCSV(p).trim().split('\r\n').length, p.children[0].nights.length + 1); const j = JSON.parse(W.toJSON(p)).children[0].stays; assert.equal(j[0].start, '2027-01-04T00:00'); j.forEach((s, i) => i && assert.equal(s.start, j[i - 1].end)); });
test('plain words mention every rule and leave no blanks', () => { for (const f of ['rivera', '2-2-3', 'grandma', 'eid', 'school-and-summer', 'texas-standard']) { const p = W.compile(example(f)), w = W.toWords(p); for (const r of p.model.rules) assert.ok(w.some(x => x.title === r.name)); for (const x of w) assert.doesNotMatch(x.text, /undefined|null|NaN|\.\.| {2}/, x.text); } });

test('property: interpreter, sweep and generated code agree on 250 random plans', async () => { const r = rng(2027); let ok = 0; for (let i = 0; i < 250; i++) ok += (await agree(randomPlan(r), r)).p.ok; assert.ok(ok > 80); });
test('property: formatting is stable and keeps the meaning of 250 random plans', () => { const r = rng(7); for (let i = 0; i < 250; i++) tidyKeepsMeaning(randomPlan(r)); });
test('property: 1,500 damaged texts never crash the compiler', () => { const r = rng(99); for (let i = 0; i < 1500; i++) survives(damage(i % 3 ? example(['rivera', 'eid', '2-2-3', 'texas-standard'][i % 4]) : randomPlan(r), r)); });
test('property: every offered order fix removes its conflict', () => { const r = rng(5); let n = 0; for (let i = 0; i < 400 && n < 60; i++) { const p = W.compile(randomPlan(r)); for (const d of p.diagnostics.filter(x => x.code === 'N301').slice(0, 1)) for (const f of d.fixes) { const q = W.compile(W.applyEdits(p.source, f.edits)); if (!q.children) { assert.ok(q.diagnostics.some(x => x.code === 'N206')); continue; } n++; assert.ok(!q.diagnostics.some(x => x.code === 'N301' && x.rules.join() === d.rules.join()), f.title); } } assert.ok(n >= 40); });

const cli = (...a) => spawnSync(process.execPath, [new URL('../bin/whosenight.js', import.meta.url).pathname, ...a], { encoding: 'utf8' }), path = n => new URL(`${n}.night`, dir).pathname;
test('command line: check, ask, build, diff, repair, explain and exit codes', () => {
  assert.equal(cli('check', path('rivera')).status, 0); assert.equal(cli('check', path('start-here')).status, 1); assert.equal(cli('check', 'missing.night').status, 2); assert.equal(cli('nonsense').status, 2);
  assert.match(cli('ask', path('rivera'), '2027-12-25').stdout, /Maya is with Ben, by Christmas/); assert.match(cli('explain', 'N401').stdout, /winter/); assert.match(cli('repair', path('start-here')).stdout, /beat Weekends/); assert.match(cli('diff', path('rivera'), path('rivera')).stdout, /^0 nights/);
  const out = join(mkdtempSync(join(tmpdir(), 'night-')), 'p.ics'); assert.equal(cli('build', path('rivera'), '--to', 'ics', '--home', 'Ben', '-o', out).status, 0); assert.match(readFileSync(out, 'utf8'), /Maya with Ben/); assert.equal(cli('build', path('start-here'), '--to', 'js').status, 1);
  const f = join(mkdtempSync(join(tmpdir(), 'night-')), 'p.night'); writeFileSync(f, 'homes   Ana,Ben\nfrom 2027-01-01 until 2027-02-01\nusually Ana'); cli('format', f, '--write'); assert.equal(readFileSync(f, 'utf8'), 'homes Ana, Ben\nfrom 2027-01-01 until 2027-02-01\nusually Ana\n');
});
