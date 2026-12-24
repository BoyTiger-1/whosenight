#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import * as W from '../src/index.js';

const HELP = `whosenight: check and compile shared custody schedules

  whosenight check plan.night            find nights with two homes or none
  whosenight ask plan.night 2031-12-24   whose night is it, and which rule says so
  whosenight build plan.night --to ics   also: js, csv, handovers, json, words
  whosenight format plan.night           print the tidy version (--write to save)
  whosenight diff old.night new.night    which nights change
  whosenight repair plan.night           search for the smallest fix
  whosenight totals plan.night           nights per home and per year
  whosenight explain N301                what a message means

  -o file     write the result to a file
  --remind 24 with "build --to ics": an alarm this many hours before each handover
  --home Ana  with "build --to ics": only the stays with Ana

Exit code: 0 fine, 1 the plan has errors, 2 the command was wrong.`;
const colour = process.stdout.isTTY && !process.env.NO_COLOR, argv = process.argv.slice(2), opts = {}, args = [];
for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (['-o', '--to', '--home', '--child', '--remind'].includes(a)) opts[a.replace(/^-+/, '')] = argv[++i]; else if (a.startsWith('-') && a !== '-') opts[a.replace(/^-+/, '')] = true; else args.push(a); }
const die = (msg, code = 2) => { console.error(msg); process.exit(code); }, [command, file, extra] = args;
const read = f => { if (!f) die('Which file? Try: whosenight --help'); try { return readFileSync(f === '-' ? 0 : f, 'utf8'); } catch (e) { return die(`Cannot read ${f}: ${e.code ?? e.message}`); } };
const show = (p, f, min = 'note') => { const list = p.diagnostics.filter(d => min !== 'error' || d.severity === 'error'); for (const d of list) console.error(`${W.render(p.source, d, { file: basename(f), colour })}\n`); };
const good = f => { const p = W.compile(read(f)); if (!p.ok) { show(p, f, 'error'); die('The plan has errors, so nothing was made.', 1); } return p; };
const output = text => { if (opts.o) { writeFileSync(opts.o, text); console.log(`Wrote ${opts.o}`); } else process.stdout.write(text.endsWith('\n') ? text : `${text}\n`); };
const childOf = p => { if (!opts.child) return 0; const i = p.model.children.findIndex(c => c.name.toLowerCase() === String(opts.child).toLowerCase()); return i < 0 ? die(`No child called ${opts.child}`) : i; };

const commands = {
  check() {
    const p = W.compile(read(file)); show(p, file); const count = s => p.diagnostics.filter(d => d.severity === s).length, e = count('error'), w = count('warning');
    if (p.ok) console.log(`Every one of ${p.children[0].nights.length.toLocaleString('en-US')} nights has exactly one home.${w ? ` ${W.plural(w, 'warning')}.` : ''}`); else console.log(`${W.plural(e, 'error')}, ${W.plural(w, 'warning')}.`);
    process.exit(p.ok ? 0 : 1);
  },
  ask() {
    const p = good(file), t = W.parseIso(extra ?? ''); if (!t) die('Give a date like 2031-12-24, or 2031-12-24T17:00');
    const at = t.day * W.DAY + (t.min ?? 1439); if (at < p.model.from || at >= p.model.until) die('That date is outside the plan.', 1);
    p.model.children.forEach((c, i) => { const s = W.stateAt(p.model, i, at), lost = s.active.filter(a => a.rule !== s.by && a.home !== s.home).map(a => W.ruleName(p.model, a.rule)); console.log(`${W.longMoment(at)}: ${c.name} is with ${p.model.homes[s.home]}, by ${W.ruleName(p.model, s.by)}${lost.length ? `, which beats ${W.list(lost)}` : ''}.`); });
  },
  build() {
    const p = good(file), kind = opts.to; let home = null; if (opts.home) { home = p.model.homes.findIndex(h => h.toLowerCase() === String(opts.home).toLowerCase()); if (home < 0) die(`No home called ${opts.home}`); }
    const make = { ics: () => W.toICS(p, { home, remind: Math.max(0, Number(opts.remind) || 0) * 60 }), js: () => W.toJS(p), csv: () => W.toCSV(p), handovers: () => W.toHandovers(p), json: () => W.toJSON(p), words: () => `${p.model.plan}\n\n${W.toWords(p).map((w, i) => `${i + 1}. ${w.title}. ${w.text}`).join('\n\n')}` };
    if (!Object.hasOwn(make, kind ?? '')) die('Use --to with ics, js, csv, handovers, json or words'); output(make[kind]());
  },
  format() { const s = read(file), f = W.format(s); if (opts.write && file !== '-') { if (f !== s) writeFileSync(file, f); console.log(f === s ? 'Already tidy.' : `Tidied ${file}`); } else output(f); },
  diff() { const a = good(file), b = good(extra), d = W.diff(a, b); if (!d) die('The two plans do not cover the same dates.', 1); console.log(`${W.plural(d.changed, 'night')} of ${d.total.toLocaleString('en-US')} change.`); for (const m of d.moved) console.log(`  ${m.nights} from ${m.before} to ${m.after}`); for (const r of d.runs.slice(0, 20)) console.log(`  ${W.longDate(r.first)}${r.last > r.first ? ` to ${W.longDate(r.last)}` : ''}: ${r.before} -> ${r.after}`); if (d.runs.length > 20) console.log(`  and ${d.runs.length - 20} more`); },
  repair() { const s = read(file), r = W.repair(s); if (r.base.ok) return console.log('Nothing to repair.'); if (!r.base.children) { show(r.base, file, 'error'); die('Fix these errors first. Repair works on plans that can be read.', 1); } if (!r.found.length) die(`No small repair found after ${r.tried} tries.`, 1); r.found.forEach((f, i) => console.log(`${i + 1}. ${f.steps.join('; then ')}\n   settles or moves ${W.plural(f.moved, 'night')}`)); if (opts.o) output(r.found[0].source); },
  totals() { const p = good(file), c = childOf(p), t = W.totals(p, c); console.log(`${p.children[c].name}: ${p.model.homes.map((h, i) => `${h} ${t.homes[i]} (${((100 * t.homes[i]) / t.nights).toFixed(1)}%)`).join(', ')} of ${t.nights} nights`); for (const y of t.years) console.log(`${y.year}  ${y.nights.map((n, i) => `${p.model.homes[i]} ${String(n).padStart(3)}`).join('   ')}${y.full ? '' : '   (part of the year)'}`); t.away.forEach((a, i) => console.log(`Longest away from ${p.model.homes[i]}: ${W.plural(a.nights, 'night')} from ${W.longDate(a.from)}`)); },
  explain() { const c = W.CODES[(file ?? '').toUpperCase()]; if (!c) { for (const [k, v] of Object.entries(W.CODES)) console.log(`${k}  ${v[0]}`); return; } console.log(`${file.toUpperCase()}: ${c[0]}\n\n${c[1]}`); },
};
if (!command || opts.help || opts.h) { console.log(HELP); process.exit(command || opts.help || opts.h ? 0 : 2); }
if (!Object.hasOwn(commands, command)) die(`There is no command "${command}".\n\n${HELP}`);
process.stdout.on('error', e => { if (e.code === 'EPIPE') process.exit(0); throw e; });
commands[command]();
