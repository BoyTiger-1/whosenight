import { EditorState, StateField, StateEffect, Transaction } from '@codemirror/state';
import { EditorView, Decoration, keymap, lineNumbers, highlightActiveLine, drawSelection } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, insertNewline } from '@codemirror/commands';
import { autocompletion, completionKeymap, closeCompletion } from '@codemirror/autocomplete';
import { setDiagnostics, lintKeymap } from '@codemirror/lint';
import { STATEMENTS, HOLIDAYS, WEEKDAYS } from '@night';
import { pieces } from './util.js';

const setHomes = StateEffect.define();
const paint = (doc, homes) => { const text = doc.toString(); return Decoration.set(pieces(text, homes).filter(p => p[1] > p[0]).map(([a, b, c]) => Decoration.mark({ class: c }).range(a, b)), true); };
const colours = StateField.define({
  create: s => ({ homes: [], deco: paint(s.doc, []) }),
  update(v, tr) { let homes = v.homes; for (const e of tr.effects) if (e.is(setHomes)) homes = e.value; return tr.docChanged || homes !== v.homes ? { homes, deco: paint(tr.newDoc, homes) } : v; },
  provide: f => EditorView.decorations.from(f, v => v.deco),
});

const STARTS = { plan: 'the title', homes: 'who the child lives with', child: 'a name and birth date', from: 'when the plan runs', exchange: 'the usual handover time', usually: 'the home when no rule applies', day: 'name a day of the year', dates: 'a list of dates', season: 'a part of the year', rule: 'a new rule', group: 'a name for several rules', expect: 'a promise to check' };
const INSIDE = { 'with ': 'who the child is with', 'every week from Friday to Sunday': 'each week', 'every 2 weeks from Friday to Sunday': 'needs "counting from"', 'every month from 1st, 3rd Friday to Sunday': 'by weekday of the month', 'every year from Dec 24 to Dec 26': 'a holiday', 'once from ': 'one time', 'rotate ': 'a repeating pattern', 'counting from ': 'the first date', 'during ': 'only in a season', 'outside ': 'not in a season', 'for ': 'only one child', 'because ': 'the reason' };
const PROMISES = ['Christmas Day alternates', 'children together', 'at most 7 nights in a row away from ', 'at most 3 handovers each week', 'handovers between 07:00 and 20:00'];
function suggest(plan) {
  return ctx => {
    const line = ctx.state.doc.lineAt(ctx.pos), before = line.text.slice(0, ctx.pos - line.from), word = /[\p{L}'’]*$/u.exec(before)[0]; if (!word && !ctx.explicit) return null;
    const m = plan()?.model, homes = m?.homes ?? [], rules = [...(m?.rules.map(r => r.name) ?? []), ...(m?.groups.map(g => g.name) ?? [])], from = ctx.pos - word.length, head = before.slice(0, before.length - word.length), opt = (l, type, detail) => ({ label: l, type, detail });
    let options = [];
    if (!head.trim()) options = /^\s/.test(line.text) ? Object.entries(INSIDE).map(([k, d]) => opt(k, 'clause', d)) : [...STATEMENTS.map(s => opt(s, 'statement', STARTS[s])), ...rules.map(r => opt(r, 'rule', 'then "beats"'))];
    else if (/^\s*(with|usually)\b/.test(head) || /away from $/.test(head) || /^\s*rotate\b/.test(head)) options = [...homes, ...(/^\s*with $/.test(head) ? ['the other home'] : /^\s*with\b/.test(head) ? ['in even years', 'in odd years', 'then'] : [])].map(h => opt(h, 'home'));
    else if (/\bbeats? |^group .* is /.test(head)) options = rules.map(r => opt(r, 'rule')); else if (/^\s*(during|outside) $/.test(head)) options = (m?.ast.nodes.filter(x => x.type === 'season' || x.type === 'dates') ?? []).map(x => opt(x.name.text, 'season'));
    else if (/^\s*every (week|\d+ weeks).*(from|to) $/.test(head) || /(1st|2nd|3rd|4th|5th|last) $/.test(head)) options = WEEKDAYS.map(d => opt(d, 'day')); else if (/(from|to|before|after) $/.test(head) && /year|season/.test(line.text)) options = [...Object.keys(HOLIDAYS), ...(m?.children.filter(c => c.born !== null).map(c => `${c.name}'s birthday`) ?? [])].map(d => opt(d, 'day'));
    else if (/^expect $/.test(head)) options = [...PROMISES.map(p => opt(p, 'promise')), ...homes.map(h => opt(`${h} has `, 'home'))]; else if (rules.some(r => head.trim() === r)) options = [opt('beats', 'word')];
    return options.length ? { from, options, validFor: /^[\p{L}'’]*$/u } : null;
  };
}
export function createEditor(parent, { doc, onChange, onCursor, plan, label = 'Plan', small = false }) {
  const view = new EditorView({ parent, state: EditorState.create({ doc, extensions: [
    small ? [] : lineNumbers(), highlightActiveLine(), drawSelection(), history(), EditorView.lineWrapping, colours, autocompletion({ override: [suggest(plan)], icons: false }),
    keymap.of([{ key: 'Enter', run: v => { const l = v.state.doc.lineAt(v.state.selection.main.head), t = l.text; if (/^(rule|dates)\b/i.test(t) && v.state.selection.main.head === l.to) { v.dispatch(v.state.replaceSelection('\n  ')); return true; } if (/^\s+$/.test(t)) { v.dispatch({ changes: { from: l.from, to: l.to, insert: '' } }); return true; } const pad = /^\s*/.exec(t)[0]; if (pad) { v.dispatch(v.state.replaceSelection(`\n${pad}`)); return true; } return insertNewline(v); } }, { key: 'Escape', run: v => closeCompletion(v) }, ...completionKeymap, ...lintKeymap, ...defaultKeymap, ...historyKeymap]),
    EditorView.contentAttributes.of({ 'aria-label': label, spellcheck: 'false', autocapitalize: 'off' }),
    EditorView.updateListener.of(u => { if (u.docChanged && !u.transactions.some(t => t.annotation(Transaction.userEvent) === 'set')) onChange?.(u.state.doc.toString()); if (u.selectionSet || u.docChanged) onCursor?.(u.state.doc.lineAt(u.state.selection.main.head).number); }),
  ] }) });
  const api = {
    view, get text() { return view.state.doc.toString(); },
    set(text) { view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, userEvent: 'set' }); },
    show(p) {
      const size = view.state.doc.length; view.dispatch({ effects: setHomes.of(p.model.homes) });
      view.dispatch(setDiagnostics(view.state, p.diagnostics.filter(d => d.start <= size).map(d => ({ from: Math.min(d.start, size), to: Math.min(Math.max(d.end, d.start), size), severity: d.severity === 'note' ? 'info' : d.severity, message: [d.message, ...d.notes].join('\n'), actions: d.fixes.slice(0, 3).map(f => ({ name: f.title, apply: () => api.edit(f.edits) })) }))));
    },
    edit(edits) { view.dispatch({ changes: edits.map(e => ({ from: e.start, to: e.end, insert: e.text })), scrollIntoView: true }); view.focus(); },
    go(start, end = start) { const size = view.state.doc.length; view.dispatch({ selection: { anchor: Math.min(start, size), head: Math.min(end, size) }, effects: EditorView.scrollIntoView(Math.min(start, size), { y: 'center' }) }); view.focus(); },
    stop() { view.destroy(); },
  };
  return api;
}
