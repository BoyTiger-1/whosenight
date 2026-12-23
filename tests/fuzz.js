// Random plans, several routes to the same answer. Run: node tests/fuzz.js [seconds] [seed]
import assert from 'node:assert/strict';
import * as W from '../src/index.js';
import { rng, randomPlan, damage } from './generate.js';

/** Load generated JavaScript without touching the disk. */
export const load = js => import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

export async function agree(source, r, { js = true, samples = 60 } = {}) {
  const p = W.compile(source); if (!p.children) return { p, compared: 0 };
  let compared = 0; const mod = js && p.ok ? await load(W.toJS(p)) : null;
  for (let c = 0; c < p.children.length; c++) {
    const seg = p.children[c].segments; assert.equal(seg[0].start, p.model.from); assert.equal(seg.at(-1).end, p.model.until);
    seg.forEach((s, i) => { assert.ok(s.end > s.start); if (i) assert.equal(s.start, seg[i - 1].end); });
    const times = []; for (let k = 0; k < samples; k++) { times.push(p.model.from + Math.floor(r() * (p.model.until - p.model.from))); const s = seg[Math.floor(r() * seg.length)]; times.push(s.start, s.end - 1); }
    for (const t of times) {
      const s = seg.find(x => t >= x.start && t < x.end), a = W.stateAt(p.model, c, t); compared++;
      assert.equal(a.home, s.home, `interpreter and sweep disagree at ${W.longMoment(t)}\n${source}`);
      if (mod) assert.equal(mod.at(t, c), p.model.homes[s.home], `generated code disagrees at ${W.longMoment(t)}\n${source}`);
    }
  }
  return { p, compared };
}
export function tidyKeepsMeaning(source) {
  const f = W.format(source), a = W.compile(source), b = W.compile(f); assert.equal(W.format(f), f, `format is not stable\n${source}\n---\n${f}`);
  assert.deepEqual(b.diagnostics.map(d => d.code).sort(), a.diagnostics.map(d => d.code).sort(), `format changed the messages\n${source}\n---\n${f}`);
  if (a.children) assert.deepEqual(b.children, a.children, `format changed the nights\n${source}\n---\n${f}`);
}
export function survives(text) { const p = W.compile(text); for (const d of p.diagnostics) { assert.ok(d.start >= 0 && d.end > d.start, d.code); assert.ok(W.CODES[d.code], d.code); assert.ok(W.render(text, d).length); for (const f of d.fixes) W.compile(W.applyEdits(text, f.edits)); } W.format(text); }

if (process.argv[1]?.endsWith('fuzz.js')) {
  const seconds = Number(process.argv[2] ?? 40), seed = Number(process.argv[3] ?? Date.now() % 1e6), r = rng(seed), t0 = Date.now(), n = { plans: 0, ok: 0, compared: 0, damaged: 0 };
  while (Date.now() - t0 < seconds * 1000) { const s = randomPlan(r); const { p, compared } = await agree(s, r, { js: n.plans % 4 === 0 }); n.plans++; n.ok += p.ok; n.compared += compared; if (n.plans % 3 === 0) tidyKeepsMeaning(s); survives(damage(s, r)); n.damaged++; }
  console.log(`seed ${seed}: ${n.plans} random plans (${n.ok} without errors), ${n.compared} moments compared, ${n.damaged} damaged texts survived`);
}
