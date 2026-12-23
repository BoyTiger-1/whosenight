// Source to source editing. The calendar pages never hold a plan of their own:
// every tap becomes one of these edits on the text, and the text is compiled
// again. So what a parent sees and what the language says cannot drift apart.
import { DAY, isoDate, clock } from './calendar.js';
import { compile } from './index.js';
import { parse } from './parser.js';
import { format, lineText } from './format.js';
import { quote, quoteRule, orderPosition } from './check.js';
import { stays } from './semantics.js';

const same = (a, b) => a.toLowerCase() === b.toLowerCase();
export const isBase = r => ['weekly', 'monthly', 'rotate'].includes(r.kind);
export const isBig = r => ['yearly', 'listed'].includes(r.kind);
const clean = s => String(s).replace(/["#\r\n]/g, ' ').replace(/\s+/g, ' ').trim();

/** A rule name nobody uses yet: "Trip", then "Trip 2". */
export function freeName(source, name) {
  const taken = parse(source).nodes.filter(n => ['rule', 'group', 'dates', 'season'].includes(n.type)).map(n => n.name.text); name = clean(name) || 'Something new';
  for (let k = 1; ; k++) { const n = k === 1 ? name : `${name} ${k}`; if (!taken.some(t => same(t, n))) return n; }
}

/** The end of the last rule or list, where a new one goes. */
function rulePosition(ast) {
  let at = -1; for (const l of ast.lines) if (l.node && ['rule', 'clause', 'dates', 'entry', 'season'].includes(l.node.type)) at = l.end;
  if (at < 0) for (const l of ast.lines) if (l.node && ['plan', 'homes', 'child', 'period', 'exchange', 'usually', 'day'].includes(l.node.type)) at = l.end;
  return at < 0 ? ast.source.length : at;
}
const insert = (s, at, text) => s.slice(0, at) + text + s.slice(at);

/**
 * Add a rule. `lines` are its clauses, `dates` an optional list to go with it.
 * It is put above the ordinary weeks. When it meets another holiday the plan
 * is left with an open question, on purpose: that is for people to settle.
 */
export function addRule(source, { name, lines, dates = null, over = null }) {
  name = freeName(source, name); const q = quoteRule(name), list = dates ? `\n\ndates ${q}\n${dates.map(d => `  ${d.from} to ${d.to}`).join('\n')}` : '';
  // The list and the rule share a name. They live in different tables, so that is allowed.
  let s = insert(source, rulePosition(parse(source)), `${list}\n\nrule ${q}\n${(dates ? [...lines, `every ${q}`] : lines).map(l => `  ${l}`).join('\n')}`);
  const { model } = compile(s), me = model.rules.find(r => same(r.name, name)); if (!me) return { source: format(s), name };
  const below = over ?? (isBig(me) ? model.rules.filter(r => r !== me && r.ok && isBase(r)).map(r => r.name) : []);
  if (below.length) s = addOrder(s, name, below);
  return { source: format(s), name };
}

/** "winner beats losers". Joins an existing group when the group already beats the same rules. */
export function addOrder(source, winner, losers) {
  const { model } = compile(source), ast = model.ast, low = new Set(losers.map(l => l.toLowerCase()));
  const covers = names => names.length === low.size && names.every(n => low.has(n.text.toLowerCase()));
  for (const o of ast.nodes) if (o.type === 'order' && o.tiers.length === 2 && o.tiers[0].length === 1 && covers(o.tiers[1])) {
    const g = ast.nodes.find(n => n.type === 'group' && same(n.name.text, o.tiers[0][0].text)), hit = model.rules.find(r => same(r.name, winner)), many = g && model.rules.some(r => g.members.some(m => same(m.text, r.name)) && isBase(r));
    if (g && !many && hit && isBig(hit) && !g.members.some(m => same(m.text, winner))) return format(insert(source, g.end, `, ${quoteRule(winner)}`));
  }
  const p = orderPosition(ast); return format(insert(source, p.at, `${p.gap}${quoteRule(winner)} beats ${losers.map(quoteRule).join(', ')}`));
}

/** Rewrite line by line. `keep(node)` returns the node, a changed node, or null to drop the line. */
function rewrite(source, keep) {
  const { lines } = parse(source), out = [];
  for (const l of lines) { if (!l.node) { out.push(l.text); continue; } const n = keep(l.node); if (n) out.push(n === l.node ? l.text : lineText(n) + (l.comment ? `  ${l.comment.text}` : '')); }
  return format(out.join('\n'));
}

/** Take a rule away, together with its list of dates and every mention of it. */
export function removeRule(source, name) {
  const ast = parse(source), rule = ast.nodes.find(n => n.type === 'rule' && same(n.name.text, name)); if (!rule) return source;
  const when = rule.clauses.find(c => c.when)?.when, listName = when?.type === 'listed' ? when.name.text : null;
  const used = n => ast.nodes.some(r => r.type === 'rule' && r !== rule && r.clauses.some(c => (c.when?.type === 'listed' && same(c.when.name.text, n)) || (c.season && same(c.season.text, n))));
  const dead = new Set([rule, ...rule.clauses]); if (listName && !used(listName)) for (const n of ast.nodes) if (n.type === 'dates' && same(n.name.text, listName)) { dead.add(n); n.entries.forEach(e => dead.add(e)); }
  const gone = new Set([name.toLowerCase()]); for (const n of ast.nodes) if (n.type === 'group' && n.members.every(m => same(m.text, name))) gone.add(n.name.text.toLowerCase());
  const left = l => l.filter(x => !gone.has(x.text.toLowerCase())), at = new Set([...dead].map(n => n.start));
  return rewrite(source, n => {
    if (at.has(n.start)) return null;
    if (n.type === 'group') { const members = left(n.members); return members.length === n.members.length ? n : members.length ? { ...n, members } : null; }
    if (n.type === 'order') {
      if (n.tiers.every(t => left(t).length === t.length)) return n;
      const tiers = n.tiers.map(left).filter(t => t.length); return tiers.length < 2 ? null : { ...n, tiers, verbs: tiers.slice(1).map((_, i) => (tiers[i].length > 1 ? 'beat' : 'beats')) };
    }
    return n;
  });
}

/** Give a rule new clauses. Its name, its place and who it beats stay as they are. */
export function changeRule(source, name, lines) {
  const ast = parse(source), rule = ast.nodes.find(n => n.type === 'rule' && same(n.name.text, name)); if (!rule) return source;
  const from = rule.end, last = rule.clauses.at(-1)?.end ?? rule.end;
  return format(source.slice(0, from) + lines.map(l => `\n  ${l}`).join('') + source.slice(last));
}

/** Write on a day, or rub it out with an empty text. */
export function setNote(source, day, text) {
  const ast = parse(source), olds = new Set(ast.nodes.filter(n => n.type === 'note' && n.date.day === day).map(n => n.start)); text = clean(text);
  const s = olds.size ? rewrite(source, n => (olds.has(n.start) ? null : n)) : source;
  if (!text) return format(s); return format(`${s.trimEnd()}\n${parse(s).nodes.at(-1)?.type === 'note' ? '' : '\n'}note ${isoDate(day)} ${text}`);
}

/**
 * A one-time change that both homes said yes to. It only outranks the rules it
 * really meets, so the text stays short enough to read.
 */
export function agreeSwap(source, { home, from, to, because = '', name }) {
  const { model } = compile(source), at = t => `${isoDate(Math.floor(t / DAY))} ${clock(t)}`, meets = model.rules.filter(r => r.ok && stays(model, r).some(s => s.start < to && s.end > from)).map(r => r.name);
  return addRule(source, { name: name || `Swap ${isoDate(Math.floor(from / DAY))}`, lines: [`with ${quote(home)}`, `once from ${at(from)} to ${at(to)}`, ...(clean(because) ? [`because ${clean(because)}`] : [])], over: meets });
}
