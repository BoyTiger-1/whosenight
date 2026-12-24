import '@fontsource/grenze/500.css';
import '@fontsource/grenze/700.css';
import '@fontsource-variable/grenze-gotisch/wght.css';
import '@fontsource/gochi-hand/400.css';
import '@fontsource/caveat-brush/400.css';
import '@fontsource/commit-mono/400.css';
import './style.css';
import './back.css';
import { $, $$, calm, esc, pack, copy, say } from './util.js';
import { S, sync, undo, canUndo, open, openLink, findDay, show, inPlan, firstDay, lastDay, home, setChild, today } from './state.js';
import { store, EXAMPLES } from './store.js';
import { compile, longDate } from '@night';
import { INKS } from './art/inks.js'; import { print } from './picture.js';

const pages = {
  '': () => import('./pages/month.js'), start: () => import('./pages/start.js'), sort: () => import('./pages/sort.js'), days: () => import('./pages/days.js'), years: () => import('./pages/years.js'), swap: () => import('./pages/swap.js'), take: () => import('./pages/take.js'),
  plan: () => import('./pages/plan.js'), learn: () => import('./pages/learn.js'), forms: () => import('./pages/forms.js'), reference: () => import('./pages/reference.js'), compare: () => import('./pages/compare.js'),
};
const BACK = ['plan', 'learn', 'forms', 'reference', 'compare'], ORDER = ['', 'years', 'days', 'sort', 'swap', 'take', ...BACK];
const TABS = [['', 'Month'], ['years', 'Years'], ['days', 'Big days'], ['sort', 'Sort out'], ['swap', 'Swap'], ['take', 'Print']];
const main = $('#main'), tools = $('#tools'), tabs = $('#tabs');
$('#wire').innerHTML = '<svg width="100%" height="34"><defs><pattern id="loop" width="30" height="34" patternUnits="userSpaceOnUse"><rect x="10" y="20" width="11" height="11" rx="2" fill="#0b1024"/><path d="M12.500 27C8 14 9 3 15.500 3S23 14 18.500 27" fill="none" stroke="#0b1024" stroke-opacity=".35" stroke-width="5"/><path d="M12.500 26C8 13 9 2.500 15.500 2.500S23 13 18.500 26" fill="none" stroke="#e9edf2" stroke-width="3.400"/><path d="M12 22C9 12 10 4 15 4" fill="none" stroke="#fff" stroke-width="1.200"/></pattern></defs><rect width="100%" height="34" fill="url(#loop)"/></svg>';

let leave = null, turn = 0, here = null;
function shell(route) {
  const back = BACK.includes(route), n = S.plan?.children && route !== 'start' ? S.two + S.none : 0, name = S.plan?.model.plan && S.plan.model.plan !== 'Untitled plan' ? S.plan.model.plan : 'Our calendar';
  document.body.dataset.route = route || 'month'; document.body.classList.toggle('isback', back); document.body.classList.toggle('isstart', route === 'start');
  tools.innerHTML = back ? `<a class="tag flip" href="#/">Turn the page back over</a><nav class="subs" aria-label="Back of the calendar">${[['plan', 'The plan'], ['learn', 'Lessons'], ['reference', 'Language'], ['forms', 'Court forms'], ['compare', 'Compare']].map(([r, t]) => `<a href="#/${r}" ${r === route ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>` : `${route === 'start' ? `<a class="tag" href="#/">Back to ${S.sample ? 'the sample' : 'our calendar'}</a>` : `<button class="tag" id="which" aria-haspopup="dialog">${esc(name)}</button>`}${S.sample && !S.first && route !== 'start' ? '<a class="tag go" href="#/start">Make our calendar</a>' : ''}<span class="gap"></span>${route === 'start' ? '' : `<button class="tag" id="find" aria-haspopup="dialog">Find a night</button><button class="tag" id="undo" ${canUndo() ? '' : 'disabled'}>Undo</button>`}`;
  tabs.innerHTML = TABS.map(([r, t]) => `<a href="#/${r}" class="t-${r || 'month'}" ${r === route ? 'aria-current="page"' : ''}>${t}${r === 'sort' && n ? `<b class="badge" title="${n} days">${n > 99 ? '99+' : n}</b><span class="sr"> days to sort out</span>` : ''}</a>`).join('') + `<a href="#/plan" class="t-back" ${back ? 'aria-current="page"' : ''}>The back</a>`;
  if ($('#which')) $('#which').onclick = calendars; if ($('#find')) $('#find').onclick = finder; if ($('#undo')) $('#undo').onclick = undo;
}
export const month = m => { const k = INKS[m], r = document.documentElement.style; r.setProperty('--month', k.paper); r.setProperty('--ink', k.ink); r.setProperty('--mid', k.mid); r.setProperty('--sky', k.sky); };

/** On the back of a page the picture shows through the paper, the wrong way round. */
function through() { const W = Math.max(360, main.clientWidth), c = document.createElement('canvas'), p = print(W, 420, { month: S.m - 1, homes: 2, dark: false }); c.className = 'through'; c.setAttribute('aria-hidden', 'true'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); main.prepend(c); }

async function go() {
  const id = ++turn, [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?'), name = Object.hasOwn(pages, path) ? path : null, q = new URLSearchParams(query); document.querySelector('dialog[open]')?.close();
  if (path === 'plans') { location.replace('#/'); return; }
  if (name !== null && !BACK.includes(name)) { sync(); if (name === '' && q.get('z')) { await openLink(q.get('z')); history.replaceState(null, '', '#/'); } if (!S.plan.children && name !== 'start') { say('One line of this plan cannot be read. It is marked on the back.'); location.hash = '#/plan'; return; } }
  let mod; try { mod = name === null ? { title: 'Not found', render(el) { el.innerHTML = '<div class="lost"><h1>This page was torn out.</h1><p>The address does not lead anywhere in this calendar.</p><a class="btn" href="#/">Back to the month</a></div>'; } } : await pages[name](); } catch { say('This page did not load. Check your connection and try again.'); return; } if (id !== turn) return;
  const from = ORDER.indexOf(here), to = ORDER.indexOf(name ?? ''), flip = BACK.includes(here) !== BACK.includes(name) ? 'over' : to >= from ? 'up' : 'down';
  await turnPage(() => { leave?.(); leave = null; delete main.dataset.ready; main.innerHTML = ''; main.className = `p-${name || 'month'}`; if (S.plan?.children) month(S.m - 1); shell(name ?? ''); const r = mod.render(main, q); leave = typeof r === 'function' ? r : null; if (r?.then) r.then(f => { if (id === turn) leave = f; else f?.(); }); if (BACK.includes(name)) through(); else main.insertAdjacentHTML('beforeend', '<a class="corner" href="#/plan">The back</a>'); main.dataset.ready = name || (name === null ? 'lost' : 'month'); }, here === null || here === name ? null : flip);
  document.title = name ? `${mod.title}, Whosenight` : 'Whosenight, a shared-parenting calendar that checks every night'; if (here !== null) { scrollTo(0, 0); main.focus({ preventScroll: true }); } here = name;
}
/** A page of a wall calendar swings up over the wire. */
export async function turnPage(change, way) {
  if (!way || calm() || !document.startViewTransition || document.hidden) { change(); return; }
  document.documentElement.dataset.turn = way; const t = document.startViewTransition(change); t.finished.finally(() => { if (document.documentElement.dataset.turn === way) delete document.documentElement.dataset.turn; }).catch(() => {}); t.ready.catch(() => {}); await t.updateCallbackDone;
}
S.listeners.add(() => shell(here ?? ''));

// ---- the two small dialogs every page shares ----
export function dialog(html, cls = '') {
  $('#slip')?.remove(); const d = document.createElement('dialog'); d.id = 'slip'; d.className = cls; d.innerHTML = `<button class="x" aria-label="Close">×</button>${html}`; document.body.append(d); $('.x', d).onclick = () => d.close(); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.showModal(); return d;
}
function finder() {
  const kids = S.plan.model.children, quick = ['Christmas 2027', 'Thanksgiving 2027', ...(kids[0].born !== null ? [`${kids[0].name}'s birthday`] : []), 'Halloween', 'today'];
  const d = dialog(`<h2>Whose night is it?</h2><form method="dialog"><label for="when">A date or a big day</label><div class="row"><input id="when" type="text" autocomplete="off" placeholder="Christmas 2031"><button class="btn">Look</button></div></form><p class="found" role="status"></p><div class="chips">${quick.map(x => `<button type="button">${esc(x)}</button>`).join('')}</div>`, 'finder');
  const look = t => { const r = findDay(t), out = $('.found', d); if (!r) { out.textContent = 'That is not a date I know. Try 24 Dec 2031, Easter 2029 or Friday.'; return; } if (!inPlan(r.day)) { out.textContent = `${longDate(r.day)} is outside this calendar. It runs from ${longDate(firstDay())} to ${longDate(lastDay())}.`; return; } d.close(); S.first = false; show(r.day); if (here === '') pages['']().then(m => m.redraw()); else location.hash = '#/'; };
  $('form', d).onsubmit = e => { e.preventDefault(); look($('#when', d).value); }; for (const b of $$('.chips button', d)) b.onclick = () => look(b.textContent); $('#when', d).focus();
}
function calendars() {
  const mine = store.plans, sample = S.sample, now = S.plan?.model.plan;
  const d = dialog(`<h2>${sample ? 'This is a sample' : 'Your calendars'}</h2>${S.plan?.children?.length > 1 ? `<fieldset><legend>Show</legend><div class="chips">${S.plan.children.map((c, i) => `<button type="button" data-kid="${i}" aria-pressed="${i === S.child}">${esc(c.name)}</button>`).join('')}</div></fieldset>` : ''}
    <div class="acts"><a class="btn" href="#/start">Make a new calendar</a>${sample ? '' : '<button class="btn quiet" id="keepit">Save a copy</button>'}<button class="btn quiet" id="share">Copy a link to this one</button></div><p><a href="#/plan">See the back of the page, where the plan is written out</a></p>
    ${mine.length ? `<h3>Saved here</h3><ul class="list">${mine.map((p, i) => `<li><button data-open="${i}">${esc(p.name)}</button><button class="rub" data-drop="${i}" aria-label="Delete ${esc(p.name)}">Delete</button></li>`).join('')}</ul>` : ''}
    <h3>Look at a sample family</h3><ul class="list">${EXAMPLES.map(e => `<li><button data-ex="${e.id}">${esc(e.about)}</button></li>`).join('')}</ul>
    <label class="tick"><input type="checkbox" id="sun" ${store.sunday ? 'checked' : ''}> Start the week on Sunday</label><p class="small">Calendars stay in this browser. A link holds the whole calendar, names and birth dates too, so send it only to people who should read it.</p>`, 'cals');
  const reload = () => { d.close(); if (here === '') pages['']().then(m => m.redraw()); else go(); };
  for (const b of $$('[data-kid]', d)) b.onclick = () => { setChild(+b.dataset.kid); reload(); }; for (const b of $$('[data-ex]', d)) b.onclick = () => { open(EXAMPLES.find(e => e.id === b.dataset.ex).source, { guest: 'sample' }); d.close(); if (here === '') reload(); else location.hash = '#/'; };
  for (const b of $$('[data-open]', d)) b.onclick = () => { const p = mine[+b.dataset.open]; open(p.source, { keep: !S.sample }); reload(); }; for (const b of $$('[data-drop]', d)) b.onclick = () => { store.drop(mine[+b.dataset.drop].name); b.closest('li').remove(); say('Deleted.'); };
  if ($('#keepit', d)) $('#keepit', d).onclick = () => { const name = `${now}, ${longDate(today()).slice(4)}`; say(store.keep(name, S.source) ? `Saved as “${name}”.` : 'This browser would not save it.'); d.close(); };
  $('#share', d).onclick = shareLink; $('#sun', d).onchange = e => { store.sunday = e.target.checked; reload(); };
}
export async function shareLink() { const url = `${location.href.split('#')[0]}#/?z=${await pack(S.source)}`; if (await copy(url)) say('Link copied. The whole calendar is inside it, so send it with care.'); else prompt('Copy this link. The whole calendar is inside it.', url); }
void compile;
addEventListener('hashchange', go);
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey && !BACK.includes(here) && !e.target.closest?.('input, textarea, .cm-editor') && canUndo()) { e.preventDefault(); undo(); } });
sync(); home(); document.fonts.load('700 40px "Grenze Gotisch Variable"').finally(() => go());
