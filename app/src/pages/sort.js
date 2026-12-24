import { applyEdits, civil, DAY, compile, diff, removeRule, addOrder, MONTHS, WEEKDAYS, weekday, longDate } from '@night';
import { $, $$, esc, n } from '../util.js';
import { S, edit, at, hour, show, kidNames, nightOf, changed } from '../state.js';
import { picture, namePlates } from '../picture.js';
import { month as inks } from '../main.js';
import { threads } from '../weave.js';

export const title = 'Sort out';
const plain = s => s.replace(/"usually"/g, 'the usual home').replace(/\b(\d\d):(\d\d)\b/g, (_, h, m) => hour(+h * 60 + +m));
export function render(el, query) {
  let i = 0, worker = null, look = false; if (query.get('here') && S.day !== null) { const d = S.day, k = list().findIndex(x => x.code === 'N301' && nightOf(d).claims.length && x.rules.every(r => nightOf(d).claims.some(c => c.rule === S.plan.model.rules[r].name))); if (k > 0) i = k; }
  function list() { return S.plan.diagnostics.filter(d => d.severity !== 'note'); }
  el.innerHTML = '<section class="scene"></section>'; const scene = $('.scene', el), homes = S.plan.model.homes, pic = picture(scene, { homes: homes.length, plain: true, low: 1 }); namePlates(scene, homes, h => `<span>${esc(at(h))}</span>`);
  const panel = document.createElement('section'); panel.className = 'ask'; scene.append(panel); let was = S.source;
  const effect = source => { const p = compile(source), a = S.plan, bad = x => { const t = threads(x, S.child); return t.clash.reduce((k, c) => k + (c > 0), 0); }; if (!p.children) return ''; const fixed = bad(a) - bad(p), d = diff(a, p, S.child); return { fixed, moved: d?.changed ?? 0 }; };
  const settle = (source, msg) => { was = source; edit(source, msg); };
  function draw() {
    const all = list(); if (!all.some(d => d.severity === 'error') && (!all.length || !look)) return finished(all); if (i >= all.length) i = 0; const d = all[i], when = d.when ?? S.plan.model.from, day = Math.floor(when / DAY), c = civil(day), x = nightOf(day); inks(c.m - 1); el.classList.remove('dawn');
    const m = S.plan.model, two = d.code === 'N301', none = d.code === 'N302', lit = two ? d.rules.map(r => x.claims.find(k => k.rule === m.rules[r].name)?.home ?? -1).filter(h => h >= 0) : none ? [] : x.lit; pic.set(c.m - 1, { dark: true, lit: two && !lit.length ? [0, 1] : lit, date: day });
    const head = `<p class="when">${WEEKDAYS[weekday(day)]}</p><p class="bigdate">${c.d} ${MONTHS[c.m - 1]} <span>${c.y}</span></p>`, errors = all.filter(z => z.severity === 'error').length;
    const foot = `<div class="foot"><span>${errors ? `${i + 1} of ${all.length} to sort out` : 'Worth a look before you sign'}</span>${all.length > 1 ? '<button class="link" id="later">Skip to the next one</button>' : ''}${S.first || S.sample ? '<a class="link" href="#/start">Make our own calendar</a>' : ''}</div>`;
    if (two) {
      const [A, B] = d.rules.map(r => m.rules[r]), says = r => x.claims.find(k => k.rule === r.name)?.home, more = /and (\d+) more/.exec(d.notes[0])?.[1], group = d.fixes.length > 2 ? d.fixes[0] : null, half = { from: hour(when) };
      const card = (win, lose) => { const h = says(win), src = addOrder(S.source, win.name, [lose.name]); return `<button class="choice" data-win="${esc(win.name)}" data-lose="${esc(lose.name)}" ${h >= 0 ? `data-h="${h}"` : ''}><small>${h >= 0 ? `At ${esc(at(m.homes[h]))}, because` : 'The other home, because'}</small><b>${esc(win.name)}</b><small>counts more than ${esc(lose.name)}</small></button>`.replace('data-win', `data-src="${esc(src)}" data-win`); };
      const pair = [A, B].sort((p, q) => (says(p) ?? 9) - (says(q) ?? 9)), g = group && effect(applyEdits(S.source, group.edits));
      panel.innerHTML = `${head}<h1>Both homes, from ${half.from}. Which one counts?</h1><div class="choices">${card(pair[0], pair[1])}${card(pair[1], pair[0])}</div>${more ? `<p>The same two meet ${more} more time${more === '1' ? '' : 's'} before ${esc(kidNames())} is grown. Your answer settles them all.</p>` : ''}${g ? `<div class="sweep"><button class="btn big sun" id="group">Big days always come first</button><p>Settles ${n(g.fixed)} days in one go.</p></div>` : ''}${foot}`;
      for (const b of $$('.choice', panel)) b.onclick = () => settle(b.dataset.src, `${b.dataset.win} comes first now.`); if (g) $('#group', panel).onclick = () => settle(applyEdits(S.source, group.edits), 'Big days come first now.');
    } else if (none) {
      panel.innerHTML = `${head}<h1>No home is down for this night.</h1><p>${esc(d.message)}. Pick the home that counts when nothing else is written.</p><div class="choices">${m.homes.map((h, k) => `<button class="choice" data-k="${k}" data-h="${k}"><small>When nothing else is written</small><b>${esc(at(h))}</b></button>`).join('')}</div>${foot}`;
      for (const b of $$('.choice', panel)) b.onclick = () => settle(applyEdits(S.source, d.fixes[+b.dataset.k].edits), `${at(m.homes[+b.dataset.k])} is the usual home now.`);
    } else {
      const promise = d.code === 'N501', trap = d.code === 'N401', line = S.source.slice(d.start, d.end).split('\n')[0], rule = m.rules.find(r => r.node.start <= d.start && Math.max(r.node.end, ...r.node.clauses.map(k => k.end)) >= d.end);
      panel.innerHTML = `${head}<h1>${esc(plain(d.message))}.</h1><p>${esc(plain(d.notes[0] ?? ''))}</p>${promise ? `<p>The plan promises: “${esc(line.replace(/^expect /, ''))}”.</p>` : ''}<div class="acts mid">${d.fixes.slice(0, 2).map((f, k) => `<button class="btn sun" data-f="${k}">${esc(trap ? f.title : f.title)}</button>`).join('')}${promise ? '<button class="btn sun" id="mend">Look for a small fix</button><button class="btn quiet" id="drop">Take the promise out</button>' : ''}${['N401', 'N402', 'N404'].includes(d.code) && rule ? '<button class="btn quiet" id="fine">That is what we want</button>' : ''}</div><div class="mended" aria-live="polite"></div>${foot}`;
      for (const b of $$('[data-f]', panel)) b.onclick = () => settle(applyEdits(S.source, d.fixes[+b.dataset.f].edits), 'Changed.');
      if ($('#fine', panel)) $('#fine', panel).onclick = () => { const end = Math.max(rule.node.end, ...rule.node.clauses.map(k => k.end)); settle(`${S.source.slice(0, end)}\n  because we agreed it${S.source.slice(end)}`, 'Kept, and marked as agreed.'); };
      if ($('#drop', panel)) $('#drop', panel).onclick = () => { const a = S.source.lastIndexOf('\n', d.start) + 1, b = S.source.indexOf('\n', d.end); settle(S.source.slice(0, a) + (b < 0 ? '' : S.source.slice(b + 1)), 'The promise is gone. Every night still has one home.'); };
      if ($('#mend', panel)) $('#mend', panel).onclick = () => { const out = $('.mended', panel), asked = S.source; out.textContent = 'Trying small changes…'; worker?.terminate(); worker = new Worker(new URL('../repair.worker.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { if (asked !== S.source) return; out.innerHTML = data.found.length ? data.found.slice(0, 3).map((f, k) => `<button class="choice" data-m="${k}"><b>${f.steps.map(esc).join(', then ')}</b><small>${n(f.moved)} night${f.moved === 1 ? '' : 's'} move</small></button>`).join('') : 'No small change is enough. Two promises may be asking for opposite things.'; for (const b of $$('[data-m]', out)) b.onclick = () => settle(data.found[+b.dataset.m].source, 'Changed.'); }; worker.postMessage(asked); };
    }
    if ($('#later', panel)) $('#later', panel).onclick = () => { i = (i + 1) % all.length; if (!i) look = false; draw(); focus(); };
  }
  const focus = () => { const h = $('h1', panel); h.tabIndex = -1; h.focus({ preventScroll: true }); };
  function finished(all) {
    const m = S.plan.model, last = civil(m.until / DAY); inks(4); el.classList.add('dawn'); pic.set(4, { dark: false, lit: [], date: null }); const T = S.plan.children[S.child].nights.length;
    panel.innerHTML = `<h1 class="done">Every night has one home.</h1><p>All ${n(T)} nights checked, from ${longDate(m.from / DAY)} to ${longDate(m.until / DAY - 1)}. Nothing in the plan disagrees with itself.</p><div class="acts mid"><a class="btn big sun" href="#/take">Print it or put it on your phone</a><a class="btn big quiet" href="#/">Back to the month</a></div>${all.length ? `<div class="foot"><button class="link" id="look">${all.length === 1 ? 'One thing is' : `${all.length} things are`} worth a look before you sign</button></div>` : ''}${S.sample ? '<div class="foot"><a class="link" href="#/start">Now make our own calendar</a></div>' : ''}`; if ($('#look', panel)) $('#look', panel).onclick = () => { look = true; i = 0; draw(); focus(); }; void last;
  }
  const listen = () => { el.classList.remove('dawn'); if (!S.plan.children) return; if (S.source !== was) { was = S.source; i = 0; } i = Math.min(i, Math.max(0, list().length - 1)); draw(); const h = $('h1', panel); h.tabIndex = -1; h.focus({ preventScroll: true }); };
  S.listeners.add(listen); draw(); void show; void removeRule; void changed; return () => { S.listeners.delete(listen); pic.stop(); worker?.terminate(); };
}
