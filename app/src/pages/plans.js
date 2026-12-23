import { compile, MAX_SOURCE } from '@night';
import { $, $$, esc, n, say } from '../util.js';
import { weave, threads } from '../weave.js';
import { store, EXAMPLES } from '../store.js';
export const title = 'Plans';
export function render(el) {
  let cloths = []; const row = (name, about, key) => `<div class="rackwrap"><a class="rack" href="#/plan" data-key="${key}"><div><b>${esc(name)}</b><span>${esc(about)}</span></div><div class="cloth" style="margin:0"></div></a>${key[0] === 'p' ? `<button class="plain" data-drop="${key.slice(1)}">Delete</button>` : ''}</div>`;
  const draw = () => {
    cloths.forEach(c => c.stop()); cloths = []; const plans = store.plans, all = new Map([...plans.map((p, i) => [`p${i}`, p.source]), ...EXAMPLES.map(e => [`e${e.id}`, e.source])]), info = s => { const p = compile(s); return `${n(p.children?.[0].nights.length ?? 0)} nights, ${p.ok ? 'no errors' : `${p.diagnostics.filter(d => d.severity === 'error').length} to fix`}`; };
    el.innerHTML = `<div class="racks"><h1>Plans</h1><h2>Yours</h2>${plans.length ? plans.map((p, i) => row(p.name, `${info(p.source)}. Saved ${new Date(p.at || 0).toLocaleDateString()}`, `p${i}`)).join('') : '<div class="none"><p>Nothing saved in this browser yet.</p><a class="btn" href="#/start">Make a first plan</a><button class="quiet" id="file">Open a .night file</button></div>'}<h2>Examples to take apart</h2>${EXAMPLES.map(e => row(e.about, info(e.source), `e${e.id}`)).join('')}</div>`;
    for (const a of $$('.rack', el)) { const s = all.get(a.dataset.key), p = compile(s), c = weave($('.cloth', a), { labels: false, years: 5, gap: 2, slits: 4 }); if (p.children) c.set(threads(p), false); cloths.push(c); a.onclick = e => { e.preventDefault(); if (a.dataset.key[0] === 'e') location.hash = `#/plan?example=${a.dataset.key.slice(1)}`; else { store.current = s; location.hash = '#/plan'; } }; }
    for (const b of $$('[data-drop]', el)) b.onclick = () => { const p = plans[+b.dataset.drop]; if (confirm(`Delete “${p.name}” from this browser?`)) { store.drop(p.name); draw(); say('Deleted.'); } };
    if ($('#file', el)) $('#file', el).onclick = () => { const f = document.createElement('input'); f.type = 'file'; f.accept = '.night,.txt'; f.onchange = async () => { if (!f.files[0]) return; if (f.files[0].size > MAX_SOURCE) return say('That file is too big to be a plan.'); store.current = await f.files[0].text(); location.hash = '#/plan'; }; f.click(); };
  };
  draw(); return () => cloths.forEach(c => c.stop());
}
