import '@fontsource-variable/gabarito/wght.css';
import '@fontsource-variable/onest/wght.css';
import '@fontsource/commit-mono/400.css';
import './style.css';
import { $, $$ } from './util.js';
const pages = { '': () => import('./pages/home.js'), start: () => import('./pages/start.js'), plan: () => import('./pages/plan.js'), compare: () => import('./pages/compare.js'), learn: () => import('./pages/learn.js'), plans: () => import('./pages/plans.js'), forms: () => import('./pages/forms.js'), reference: () => import('./pages/reference.js') };
const NAV = [['start', 'Start'], ['plan', 'Editor'], ['learn', 'Lessons'], ['plans', 'Plans'], ['forms', 'Court forms'], ['reference', 'Reference']];
$('#top').innerHTML = `<a class="logo" href="#/"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#ee5f95" d="M2 4h16v24H2z"/><path fill="#006e4d" d="M18 4h12v24H18z"/><path fill="#ffe100" d="M14 4h4v24h-4z"/></svg>Whosenight</a><button class="menu" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav" aria-label="Pages">${NAV.map(([r, t]) => `<a href="#/${r}">${t}</a>`).join('')}</nav>`;
$('#foot').innerHTML = `<p>Whosenight is a tool for writing schedules, not legal advice. A court order always comes first. It is not made for families where contact is unsafe.</p><p>Plans stay in this browser. A shared link holds the whole plan, names and birth dates included, so send it only to people who should read it.</p>`;
const menu = $('.menu'); menu.onclick = () => { const on = document.body.classList.toggle('open'); menu.setAttribute('aria-expanded', on); };
let leave = null, turn = 0;
async function go() {
  const id = ++turn, [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?'), name = Object.hasOwn(pages, path) ? path : null, main = $('#main');
  document.body.classList.remove('open'); menu.setAttribute('aria-expanded', 'false');
  for (const a of $$('#nav a')) if (a.getAttribute('href') === `#/${path}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  let page; try { page = name === null ? { title: 'Not found', render(el) { el.innerHTML = '<section class="nowhere"><h1>That page does not exist.</h1><p><a class="btn" href="#/">Go to the first page</a></p></section>'; } } : await pages[name](); } catch { page = { title: 'Offline', render(el) { el.innerHTML = '<section class="nowhere"><h1>The page did not load.</h1><p>Check the connection, then reload.</p></section>'; } }; }
  if (id !== turn) return; leave?.(); leave = null; delete main.dataset.ready; main.innerHTML = ''; main.className = `page-${path || 'home'}`; document.body.dataset.route = path || 'home'; document.title = page.title ? `${page.title} | Whosenight` : 'Whosenight: a language for shared custody schedules';
  scrollTo(0, 0); const stop = await page.render(main, new URLSearchParams(query)); if (id !== turn) { stop?.(); return; } leave = stop; main.dataset.ready = path || 'home'; if (id > 1) main.focus({ preventScroll: true });
}
addEventListener('hashchange', go); go();
