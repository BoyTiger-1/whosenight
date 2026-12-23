// Things built on top of the compiler: comparing two plans, and searching for
// a small change that keeps every promise in the plan.
import { DAY, isoDate } from './calendar.js';
import { compile } from './index.js';
import { applyEdits } from './diagnostics.js';
import { quote, quoteRule } from './check.js';

/** Nights that differ between two compiled plans, for the days both cover. */
export function diff(a, b, child = 0) {
  if (!a.children || !b.children) return null;
  const from = Math.max(a.model.from, b.model.from) / DAY, until = Math.min(a.model.until, b.model.until) / DAY, name = a.children[child]?.name, other = Math.max(0, b.children.findIndex(c => c.name === name)), runs = [];
  if (until <= from || !a.children[child] || !b.children[other]) return null;
  const A = a.children[child].nights, B = b.children[other].nights, oa = from - a.model.from / DAY, ob = from - b.model.from / DAY; let changed = 0; const moved = new Map();
  for (let i = 0; i < until - from; i++) {
    const x = a.model.homes[A[oa + i]] ?? null, y = b.model.homes[B[ob + i]] ?? null; if (x === y) continue; changed++; const k = `${x}\n${y}`; moved.set(k, (moved.get(k) ?? 0) + 1);
    const l = runs.at(-1); if (l && l.last === from + i - 1 && l.before === x && l.after === y) l.last++; else runs.push({ first: from + i, last: from + i, before: x, after: y });
  }
  return { from, until, total: until - from, changed, runs, moved: [...moved].map(([k, nights]) => { const [before, after] = k.split('\n'); return { before, after, nights }; }) };
}

/**
 * Program repair. Tries small edits (order two rules, swap the even and odd
 * years of a rule, shift an alternating week, swap the halves) alone and in
 * pairs, compiles every candidate, and keeps the ones with no errors. The
 * result is sorted by how few nights move.
 */
export function repair(source, { budget = 400, want = 5, clock = () => performance.now(), limit = 4000 } = {}) {
  const start = clock(), base = compile(source), found = [], seen = new Set([source]); let tried = 0;
  if (base.ok || !base.children) return { found, tried, base };
  const errors = p => p.diagnostics.filter(d => d.severity === 'error').length, reference = base;
  let layer = [{ source, plan: base, steps: [] }];
  for (let depth = 0; depth < 3 && layer.length && tried < budget; depth++) {
    const next = [];
    for (const c of layer) for (const e of candidates(c.source, c.plan)) {
      if (tried >= budget || clock() - start > limit) break; const text = applyEdits(c.source, e.edits); if (seen.has(text)) continue; seen.add(text); tried++;
      const plan = compile(text); if (!plan.children) continue; const item = { source: text, plan, steps: [...c.steps, e.title] };
      if (plan.ok) found.push(item); else if (errors(plan) <= errors(c.plan)) next.push(item);
    }
    if (found.length) break;                 // a shorter repair exists, so do not look for longer ones
    layer = next.sort((a, b) => errors(a.plan) - errors(b.plan)).slice(0, 12);
  }
  for (const f of found) f.moved = f.plan.children.reduce((n, c, i) => n + (diff(reference, f.plan, i)?.changed ?? 0), 0);
  found.sort((a, b) => a.steps.length - b.steps.length || a.moved - b.moved); return { found: found.slice(0, want), tried, base };
}
function candidates(source, plan) {
  const out = [], { model } = plan;
  for (const d of plan.diagnostics) if (d.severity === 'error' && ['N301', 'N302'].includes(d.code)) for (const f of d.fixes) out.push({ title: f.title, edits: f.edits });
  if (out.length) return dedupe(out);
  for (const r of model.rules) {
    const w = r.clause.with, t = w?.turns.list;
    if (r.parity && t?.length === 2) out.push({ title: `Swap the even and odd years of ${r.name}`, edits: [{ start: w.start, end: w.end, text: `with ${t.map((x, i) => `${t[1 - i].homes.map(h => quote(h.text)).join(' then ')} in ${x.years} years`).join(', ')}` }] });
    if (r.kind === 'weekly' && r.weeks > 1) for (let k = 1; k < Math.min(r.weeks, 4); k++) { const c = r.clause.counting.counting; out.push({ title: `Start ${r.name} ${k === 1 ? 'one week' : `${k} weeks`} later`, edits: [{ start: c.start, end: c.end, text: isoDate(Math.floor(r.anchor / DAY) + 7 * k) }] }); }
  }
  // Turn round an order the plan already has.
  for (const o of model.orders) if (o.tiers.length === 2) out.push({ title: `Let ${o.node.tiers[1].map(x => x.text).join(', ')} beat ${o.node.tiers[0].map(x => x.text).join(', ')}`, edits: [{ start: o.node.start, end: o.node.end, text: `${o.node.tiers[1].map(x => quoteRule(x.text)).join(', ')} ${o.node.tiers[1].length > 1 ? 'beat' : 'beats'} ${o.node.tiers[0].map(x => quoteRule(x.text)).join(', ')}` }] });
  return out;
}
const dedupe = l => [...new Map(l.map(x => [x.title, x])).values()];
