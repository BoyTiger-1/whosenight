import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compile, format } from '../src/index.js';
import { MANUAL } from '../app/src/manual.js';
import { LESSONS } from '../app/src/lessons.js';
import { write } from '../app/src/questions.js';
import { markdown } from '../study/manual.js';

const say = p => p.diagnostics.filter(d => d.severity !== 'note').map(d => `${d.code} ${d.message}`).join('\n');
test('every example in the reference compiles', () => { for (const m of MANUAL) { const p = compile(m.source); assert.ok(p.ok, `${m.id}: ${say(p)}`); assert.equal(say(p), '', m.id); } });
test('docs/LANGUAGE.md is up to date', () => assert.equal(readFileSync(new URL('../docs/LANGUAGE.md', import.meta.url), 'utf8'), markdown()));
test('no lesson is solved at the start, and every model answer solves it', () => { LESSONS.forEach((l, i) => { assert.ok(!l.done(compile(l.start)), `lesson ${i + 1} is already solved`); const p = compile(l.answer); assert.ok(l.done(p), `lesson ${i + 1}: ${say(p)}`); }); });
test('the start page never writes a plan that clashes', () => {
  const base = { a: 'Ana', b: 'Ben', child: 'Maya', born: '2019-03-14', time: '18:00' }, pick = ['', 'a', 'b']; let n = 0;
  for (const pattern of ['weekends', 'monthly', 'week', '223', '2255']) for (const start of ['2027-01-04', '2028-06-07']) for (let k = 0; k < 24; k++) {
    const c = i => pick[Math.floor((k * 7 + i * 5 + i * k) % 3)], a = { ...base, pattern, start, dinner: k % 2 === 0, thanks: c(1), xmas: c(2), ny: c(3), july: c(4), mum: c(5), dad: c(6) }, src = write(a), p = compile(src); n++;
    assert.ok(p.ok, `${JSON.stringify(a)}\n${src}\n${say(p)}`); assert.equal(format(src), src);
    if (a.xmas && a.xmas !== a.ny && a.ny) assert.ok(!p.diagnostics.some(d => d.code === 'N401'), src);
  }
  assert.equal(n, 240);
});
test('names from the form can be awkward', () => { for (const [a, b, child] of [['Then', 'In'], ["Mum's", 'Dad and Jo'], ['José María', '李'], ['7', '8']].map(x => [...x, 'Even'])) { const p = compile(write({ a, b, child, born: '2019-03-14', start: '2027-01-04', time: '18:00', pattern: 'week', xmas: 'a', ny: 'b' })); assert.ok(p.ok, `${a}/${b}: ${say(p)}`); assert.deepEqual(p.model.homes, [a, b]); } });
