import { civil, dayOf, daysIn, setNote, DAY, MONTHS, longDate, totals } from '@night';
import { $, $$, esc, n, calm } from '../util.js';
import { S, edit, show, nightOf, firstDay, lastDay, inPlan, today, hour, fullDay, shortDay, at, kidNames, home, changed } from '../state.js';
import { store } from '../store.js';
import { picture, namePlates } from '../picture.js';
import { gridHTML } from '../grid.js';
import { month as inks, turnPage } from '../main.js';

export const title = 'Month';
let api = null; export const redraw = () => api?.();
export function render(el) {
  let pic = null, plates = null, shown = '', writing = false;
  el.innerHTML = '<section class="top" aria-label="Picture of the month"><div class="turner"><button class="arrow" id="prev" aria-label="Month before"></button><h1 id="mname" aria-live="polite"></h1><button class="arrow next" id="next" aria-label="Month after"></button></div></section><section class="strip" aria-label="This night"></section><section class="grid" aria-label="Nights of the month"></section>';
  const top = $('.top', el), strip = $('.strip', el), grid = $('.grid', el);
  const homes = () => S.plan.model.homes;
  // The moon stands over the year, where there is always clear sky. A phone has no room for it.
  const moonAt = () => { const y = $('#mname span', el)?.getBoundingClientRect(), t = top.getBoundingClientRect(), r = y ? y.width * .24 : 0; return y && t.width > 620 ? { x: y.left - t.left + y.width / 2, y: y.top - t.top - r * .55, r } : null; };
  function build() { pic?.stop(); $('.art', top)?.remove(); $('.plates', top)?.remove(); pic = picture(top, { homes: homes().length, moonAt }); plates = namePlates(top, homes(), h => `<span>${esc(at(h))}</span>`); shown = homes().join('\n'); }
  function draw(way = null) {
    const change = () => {
      if (homes().join('\n') !== shown) build(); inks(S.m - 1); const night = S.day !== null ? nightOf(S.day) : null;
      $('#mname', el).innerHTML = `${MONTHS[S.m - 1]} <span>${S.y}</span>`; pic.set(S.m - 1, { dark: !!night, lit: night?.lit ?? [], date: S.day }); if (pic.place) plates.put(pic.place);
      grid.innerHTML = gridHTML(S.plan, { y: S.y, m: S.m, child: S.child, day: S.day, sunday: store.sunday, today: today() }); drawStrip(night);
      const a = civil(firstDay()), b = civil(lastDay()), k = S.y * 12 + S.m; $('#prev', el).disabled = k <= a.y * 12 + a.m; $('#next', el).disabled = k >= b.y * 12 + b.m;
    };
    return turnPage(change, way);
  }
  const sentence = x => {
    if (x.home === -2) { const c = x.claims.map(k => `${k.rule} says ${k.home < 0 ? 'the other home' : esc(at(homes()[k.home]))}`); return [`Two homes on one night`, `${c.join('. ')}. The plan never says which one counts.`]; }
    if (x.home === -1) return ['No home on this night', 'Nothing in the plan says where to sleep.']; const nx = x.next, who = esc(at(homes()[x.home]));
    return [who, `${x.by ? `Because of ${/^Swap \d{4}/.test(x.by) ? 'a swap you agreed' : esc(x.by)}. ` : 'The usual home. '}${nx && nx.home >= 0 ? `Then ${esc(at(homes()[nx.home]))} from ${shortDay(Math.floor(nx.start / DAY))}, ${hour(nx.start)}.` : ''}`];
  };
  function drawStrip(x) {
    const kid = kidNames(), bad = S.two + S.none, one = S.plan.children[S.child].name, now = today();
    if (S.first && x) { strip.className = 'strip hello'; strip.innerHTML = `<div class="say"><h2>Two homes on one night.</h2><p>This sample plan promises ${esc(one)} to both Ana and Ben on ${fullDay(x.day)}. Whosenight checks a shared-parenting plan night by night, until your child is grown.</p></div><div class="acts"><a class="btn big" href="#/start">Make our calendar</a><a class="btn quiet" href="#/sort">Settle this night</a></div>`; return; }
    if (writing && x) {
      const old = S.plan.model.notes.filter(k => k.day === x.day).map(k => k.text).join(', '); strip.className = 'strip writing'; strip.innerHTML = `<form class="say"><label for="ink">Write on ${fullDay(x.day)}</label><div class="row"><input id="ink" class="hand1" type="text" maxlength="60" autocomplete="off" placeholder="Dentist at 3:30"><button class="btn">Write it</button>${old ? '<button type="button" class="btn quiet" id="rub">Rub it out</button>' : ''}<button type="button" class="btn quiet" id="nope">Cancel</button></div></form>`;
      const i = $('#ink', strip), done = t => { writing = false; if (t !== null) edit(setNote(S.source, x.day, t), t ? 'Written on the calendar.' : 'Rubbed out.'); draw(); refocus(); }; i.value = old; i.focus(); $('form', strip).onsubmit = e => { e.preventDefault(); done(i.value); }; $('#nope', strip).onclick = () => done(null); if ($('#rub', strip)) $('#rub', strip).onclick = () => done(''); i.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } }; return;
    }
    if (x) {
      const [a, b] = sentence(x), tonight = x.day === now, note = S.plan.model.notes.filter(k => k.day === x.day); strip.className = `strip ${x.home < 0 ? 'bad' : `h${x.home}`}`;
      strip.innerHTML = `<div class="say"><p class="date">${tonight ? 'Tonight, ' : ''}${fullDay(x.day)}</p><h2 ${x.home >= 0 ? `class="hand${x.home % 2} pen" style="--c:var(--p${x.home})"` : ''}>${a}</h2><p>${b}</p></div><div class="acts">${x.home < 0 ? '<a class="btn" href="#/sort?here=1">Sort this out</a>' : `<a class="btn" href="#/swap?day=${x.day}">Ask to swap</a>`}<button class="btn quiet" id="write">${note.length ? 'Change the note' : 'Write on this day'}</button><button class="btn quiet" id="day">Back to the month</button></div>`;
      $('#write', strip).onclick = () => { writing = true; drawStrip(x); }; $('#day', strip).onclick = () => { S.day = null; draw(); $('.grid .d[tabindex="0"]', el)?.focus(); }; return;
    }
    const first = firstDay(), wait = first - now, f = nightOf(first), T = S.plan.children[S.child].nights.length; strip.className = `strip ${bad ? 'warn' : ''}`;
    const text = S.guest ? [S.guest === 'sample' ? 'A sample family' : 'A calendar someone sent', `Nothing is saved until you keep it. ${store.has ? 'Your own calendar is still here.' : ''}`] : bad ? [`${n(bad)} ${bad === 1 ? 'day needs' : 'days need'} sorting out`, `${S.two ? `${n(S.two)} with two homes` : ''}${S.two && S.none ? ', ' : ''}${S.none ? `${n(S.none)} with none` : ''}. ${n(T)} nights checked.`] : wait > 0 ? [`${wait === 1 ? 'Starts tomorrow' : `${n(wait)} sleeps to go`}`, `The first night is ${shortDay(first)}, at ${esc(at(homes()[f.home] ?? ''))}. All ${n(T)} nights have one home.`] : [`All ${n(T)} nights have one home`, `Tap a night to see why, to write on it or to ask for a swap.`];
    strip.innerHTML = `<div class="say"><h2>${text[0]}</h2><p>${text[1]}</p></div><div class="acts">${S.guest ? '<button class="btn" id="keep">Keep this calendar</button><button class="btn quiet" id="mine">' + (store.has ? 'Back to mine' : 'Back to the start') + '</button>' : bad ? '<a class="btn" href="#/sort">Sort them out</a>' : '<a class="btn" href="#/take">Print it or put it on your phone</a>'}${inPlan(now) && !S.guest ? '<button class="btn quiet" id="tonight">Tonight</button>' : ''}</div>`;
    if ($('#keep', strip)) $('#keep', strip).onclick = () => { const s = S.source; if (store.has) store.keep(S.plan.model.plan === '' ? 'Before' : 'My calendar before the link', store.current); store.current = s; S.guest = false; S.first = false; changed(); draw(); };
    if ($('#mine', strip)) $('#mine', strip).onclick = () => { S.guest = false; S.source = ''; S.plan = null; location.hash = '#/'; import('../state.js').then(m => { m.sync(); S.first = !store.has; home(); changed(); draw(); }); };
    if ($('#tonight', strip)) $('#tonight', strip).onclick = () => { show(now); draw(); };
  }
  const refocus = () => $(`.d[data-d="${S.day}"]`, el)?.focus({ preventScroll: true });
  const step = k => { const v = S.y * 12 + S.m - 1 + k; S.y = Math.floor(v / 12); S.m = v % 12 + 1; S.day = null; writing = false; draw(k > 0 ? 'up' : 'down'); };
  $('#prev', el).onclick = () => step(-1); $('#next', el).onclick = () => step(1);
  const pick = d => { if (!inPlan(d)) return; const c = civil(d), way = c.y * 12 + c.m > S.y * 12 + S.m ? 'up' : c.y * 12 + c.m < S.y * 12 + S.m ? 'down' : null; writing = false; S.first = false; show(d); return draw(way).then?.(refocus) ?? refocus(); };
  grid.onclick = e => { const b = e.target.closest('[data-d]'); if (b) { const d = +b.dataset.d; if (d === S.day) { S.day = null; writing = false; draw(); $(`.d[data-d="${d}"]`, el)?.focus(); } else pick(d); } };
  grid.onkeydown = e => { const b = e.target.closest('[data-d]'); if (!b) return; const d = +b.dataset.d, c = civil(d), move = k => { const y = c.y + Math.floor((c.m - 1 + k) / 12), m = (c.m - 1 + k + 12) % 12 + 1; return dayOf(y, m, Math.min(c.d, daysIn(y, m))); }, to = { ArrowRight: d + 1, ArrowLeft: d - 1, ArrowDown: d + 7, ArrowUp: d - 7, PageDown: move(1), PageUp: move(-1), Home: dayOf(c.y, c.m, 1), End: dayOf(c.y, c.m, daysIn(c.y, c.m)) }[e.key]; if (to !== undefined) { e.preventDefault(); pick(to); } else if (e.key === 'Escape' && S.day !== null) { S.day = null; draw(); $(`.d[data-d="${d}"]`, el)?.focus(); } };
  // Swipe between months on a phone.
  let x0 = null, y0 = 0; el.ontouchstart = e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }; el.ontouchend = e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dy) < 45 && !$(dx < 0 ? '#next' : '#prev', el).disabled) step(dx < 0 ? 1 : -1); };
  build(); draw(); api = draw; const listen = () => { if (S.plan.children) draw(); }; S.listeners.add(listen); void calm; void longDate; void totals;
  return () => { api = null; S.listeners.delete(listen); pic?.stop(); };
}
