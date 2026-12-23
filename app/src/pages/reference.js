import { CODES, HOLIDAYS, LISTED_DAYS, compile } from '@night';
import { $, $$, esc, codeHTML, pack, calm } from '../util.js';
import { weave, threads } from '../weave.js';
import { MANUAL, GRAMMAR, MEANING } from '../manual.js';
export const title = 'Reference';
const prose = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
export function render(el, query) {
  const cloths = [], extra = [['meaning', 'What a plan means'], ['days', 'Named days'], ['grammar', 'Grammar'], ['messages', 'Messages'], ['cli', 'Command line']], toc = [...MANUAL.map(m => [m.id, m.title]), ...extra];
  el.innerHTML = `<div class="book"><h1>Reference</h1><nav class="toc" aria-label="Contents">${toc.map(([i, t]) => `<button data-to="${i}">${esc(t)}</button>`).join('')}</nav><div>
    ${MANUAL.map(m => `<section class="entry" id="r-${m.id}"><h2>${esc(m.title)}</h2><div>${m.text.map(t => `<p>${prose(t)}</p>`).join('')}</div><div class="try" data-m="${m.id}"><pre class="code" tabindex="0" aria-label="Example">${codeHTML(m.code, compile(m.source).model.homes)}</pre><div class="cloth"></div><a href="#/plan">Try it in the editor</a></div></section>`).join('')}
    <section class="entry" id="r-meaning"><h2>What a plan means</h2><ol style="grid-column:1/-1;max-width:46rem">${MEANING.map(t => `<li>${prose(t)}</li>`).join('')}</ol></section>
    <section class="entry" id="r-days"><h2>Named days</h2><p>${Object.keys(HOLIDAYS).map(esc).join(', ')}.</p><p>These are never guessed, because they depend on sighting the moon or on a local calendar. List them with <code>dates</code>: ${LISTED_DAYS.join(', ')}.</p></section>
    <section class="entry" id="r-grammar"><h2>Grammar</h2><pre class="grammar" tabindex="0" aria-label="Grammar">${esc(GRAMMAR)}</pre></section>
    <section class="entry" id="r-messages"><h2>Messages</h2><table class="codes">${Object.entries(CODES).map(([c, [t, d]]) => `<tr id="r-${c}"><td><code>${c}</code></td><td>${esc(t)}</td><td>${esc(d)}</td></tr>`).join('')}</table></section>
    <section class="entry" id="r-cli"><h2>Command line</h2><p>The same compiler runs in a terminal with Node 20 or later and has no dependencies. It exits with 0 when the plan is fine, 1 when it has errors and 2 when the command was wrong.</p><pre class="code try" tabindex="0" aria-label="Commands">node bin/whosenight.js check plan.night
node bin/whosenight.js ask plan.night 2031-12-24
node bin/whosenight.js build plan.night --to ics -o plan.ics
node bin/whosenight.js format plan.night --write
node bin/whosenight.js diff old.night new.night
node bin/whosenight.js repair plan.night
node bin/whosenight.js totals plan.night
node bin/whosenight.js explain N301</pre></section></div></div>`;
  for (const t of $$('[data-m]', el)) { const m = MANUAL.find(x => x.id === t.dataset.m), p = compile(m.source), c = weave($('.cloth', t), { labels: false, years: 3, gap: 2 }); c.set(threads(p), false); cloths.push(c); pack(m.source).then(z => { $('a', t).href = `#/plan?z=${z}`; }); }
  const go = (id, focus) => { const s = $(`#r-${CSS.escape(id)}`, el); if (!s) return; s.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); if (focus) { const h = $('h2', s) ?? s; h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  for (const b of $$('[data-to]', el)) b.onclick = () => go(b.dataset.to, true); if (query.get('at')) setTimeout(() => go(query.get('at')), 60);
  const seen = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) for (const b of $$('[data-to]', el)) x.target.id === `r-${b.dataset.to}` ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }, { rootMargin: '-10% 0px -80% 0px' }); $$('.entry', el).forEach(s => seen.observe(s));
  return () => { seen.disconnect(); cloths.forEach(c => c.stop()); };
}
