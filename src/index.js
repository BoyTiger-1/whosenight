import { parse } from './parser.js';
import { resolve } from './resolve.js';
import { analyse } from './check.js';
export * from './calendar.js';
export * from './diagnostics.js';
export { parse, lex, STATEMENTS, CLAUSES } from './parser.js';
export { stateAt, timeline, stays, nightsOf, NONE, CONFLICT } from './semantics.js';
export { ruleName, quote, fullYears, plural } from './check.js';
export { list, resolve } from './resolve.js';

export const MAX_SOURCE = 100_000;
const RANK = { error: 0, warning: 1, note: 2 };

/** Source to a checked plan. Never throws on any input text. */
export function compile(source) {
  if (source.length > MAX_SOURCE) source = source.slice(0, MAX_SOURCE);
  const ast = parse(source), { model, diagnostics } = resolve(ast), broken = diagnostics.some(d => d.severity === 'error');
  let children = null;
  // Rules that failed to resolve are left out, so nights are only shown when names and dates are sound.
  if (!broken) { const a = analyse(model); children = a.children; diagnostics.push(...a.diagnostics); }
  diagnostics.sort((a, b) => RANK[a.severity] - RANK[b.severity] || a.start - b.start);
  return { source, ast, model, children, diagnostics, ok: !diagnostics.some(d => d.severity === 'error') };
}
export { format, lineText, dayText, turnsText } from './format.js';
export { toJS, toICS, toCSV, toJSON, toWords, totals, visits, chain, handovers, toHandovers } from './emit.js';
export { diff, repair } from './tools.js';
export { addRule, removeRule, changeRule, addOrder, setNote, freeName, agreeSwap, isBase, isBig } from './edit.js';
