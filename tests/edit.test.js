import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as W from '../src/index.js';
import { rng, randomPlan } from './generate.js';

const dir = new URL('../examples/', import.meta.url), example = n => readFileSync(new URL(`${n}.night`, dir), 'utf8');
const day = s => W.parseIso(s).day, home = (s, at) => { const p = W.compile(s), t = W.parseIso(at); return p.model.homes[W.stateAt(p.model, 0, t.day * W.DAY + (t.min ?? 1439)).home]; };
const HEAD = 'homes Ana, Ben\nchild Maya born 2019-03-14\nfrom 2027-01-04 until 2031-01-04\nexchange at 18:00\nusually Ana\n';

test('note: written on a day, changed, rubbed out, and never moves a night', () => {
  const s = example('rivera'), a = W.setNote(s, day('2027-03-04'), 'Dentist, 15:30 "sharp" # now'), p = W.compile(a); assert.ok(p.ok); assert.deepEqual(p.model.notes, [{ day: day('2027-03-04'), text: 'Dentist, 15:30 sharp now' }]);
  assert.equal(W.diff(W.compile(s), p).changed, 0); const b = W.setNote(a, day('2027-03-04'), 'Violin beats football'); assert.equal(W.compile(b).model.notes.length, 1); assert.ok(W.compile(b).ok); assert.equal(W.setNote(b, day('2027-03-04'), ''), s);
});
test('note: outside the plan gives a note, never an error', () => { const p = W.compile(`${HEAD}note 2040-01-01 Far away\n`); assert.ok(p.ok); assert.equal(p.diagnostics[0].code, 'N411'); });
test('note: goes into the calendar file and the JSON', () => { const p = W.compile(`${HEAD}note 2027-03-04 Dentist, 15:30\n`); assert.match(W.toICS(p), /DTSTART;VALUE=DATE:20270304\r\nDTEND;VALUE=DATE:20270305\r\nSUMMARY:Dentist\\, 15:30/); assert.equal(JSON.parse(W.toJSON(p)).notes[0].date, '2027-03-04'); });
test('reminders: one alarm before each handover, none for the first day', () => { const p = W.compile(example('rivera')), s = W.toICS(p, { remind: 1440 }), stays = W.visits(p.children[0].segments).length; assert.equal(s.match(/BEGIN:VALARM/g).length, stays - 1); assert.match(s, /TRIGGER:-PT1440M/); assert.ok(!W.toICS(p).includes('VALARM')); });

test('adding a holiday puts it above ordinary weeks and joins the group', () => {
  const { source } = W.addRule(example('rivera'), { name: 'Halloween', lines: ['with Ben', 'every year from Halloween 16:00 to Halloween + 1 day 08:00'] }), p = W.compile(source); assert.ok(p.ok);
  assert.match(source, /group Holidays is .*Halloween\n/); assert.equal(source.match(/beat/g).length, 1); assert.equal(home(source, '2027-10-31'), 'Ben');
});
test('a list of dates can come with its rule, and leaves with it', () => { const s = example('rivera'), r = W.addRule(s, { name: 'Eid al-Fitr', lines: ['with Ana'], dates: [{ from: '2027-03-09', to: '2027-03-11' }] }); assert.ok(W.compile(r.source).ok, r.source); assert.equal(W.removeRule(r.source, 'Eid al-Fitr'), s); });
test('two holidays on one day stay an open question', () => { const { source } = W.addRule(example('rivera'), { name: 'Winter trip', lines: ['with Ben', 'every year from Dec 20 to Dec 28'] }); const p = W.compile(source); assert.ok(!p.ok); assert.ok(p.diagnostics.some(d => d.code === 'N301' && /Christmas/.test(d.message))); });
test('names are never reused', () => { assert.equal(W.freeName(example('rivera'), 'christmas'), 'christmas 2'); assert.equal(W.freeName(HEAD, '  '), 'Something new'); });
test('changing a rule keeps its rank', () => { const s = W.changeRule(example('rivera'), 'Christmas', ['with Ben', 'every year from Dec 23 to Dec 26']); const p = W.compile(s); assert.equal(home(s, '2028-12-25'), 'Ben'); assert.match(s, /group Holidays is Thanksgiving, Christmas/); assert.ok(p.diagnostics.some(d => d.code === 'N501')); });
test('a swap moves exactly the nights asked for and can be undone', () => {
  const s = example('rivera'), from = day('2027-12-24') * W.DAY + 1080, to = day('2027-12-27') * W.DAY + 1080, a = W.agreeSwap(s, { home: 'Ana', from, to, because: 'Grandma visits' }), p = W.compile(a.source); assert.equal(home(a.source, '2027-12-25'), 'Ana');
  const d = W.diff(W.compile(s), p); assert.equal(d.changed, 2); assert.ok(d.runs.every(r => r.first >= day('2027-12-24') && r.last < day('2027-12-27'))); assert.equal(W.removeRule(a.source, a.name), s);
  const twice = W.agreeSwap(a.source, { home: 'Ben', from, to }); assert.equal(home(twice.source, '2027-12-25'), 'Ben'); assert.ok(!W.compile(twice.source).diagnostics.some(x => x.code === 'N301'));
});
test('property: a rule can be taken out of any example, and only its own nights move', () => {
  for (const f of readdirSync(dir)) { const s = readFileSync(new URL(f, dir), 'utf8'), p = W.compile(s); for (const r of p.model.rules) { const q = W.compile(W.removeRule(s, r.name)); assert.ok(q.children, `${f}: ${r.name}\n${q.diagnostics[0]?.message}`); assert.equal(q.model.rules.length, p.model.rules.length - 1); if (p.ok && q.ok) { const d = W.diff(p, q); for (const run of d.runs) for (let n = run.first; n <= run.last; n++) assert.ok(W.stays(p.model, r).some(x => x.start < (n + 1) * W.DAY && x.end > n * W.DAY - W.DAY), `${f}: ${r.name}`); } } }
});
test('property: a swap always wins its own nights on 200 random plans', () => {
  const r = rng(77); let n = 0; for (let i = 0; i < 400 && n < 200; i++) { const s = randomPlan(r), p = W.compile(s); if (!p.ok) continue; n++; const from = p.model.from + W.DAY * (30 + Math.floor(r() * 200)) + 1080, to = from + W.DAY * (1 + Math.floor(r() * 5)), h = p.model.homes[Math.floor(r() * p.model.homes.length)], q = W.compile(W.agreeSwap(s, { home: h, from, to }).source); assert.ok(q.children, s); for (let t = from; t < to; t += 700) assert.equal(q.model.homes[W.stateAt(q.model, 0, t).home], h, s); } assert.ok(n > 100);
});
