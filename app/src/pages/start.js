import { compile, isoDate, dayOf, weekday, parseIso, civil, mod } from '@night';
import { $, $$, esc, n } from '../util.js';
import { S, open, at } from '../state.js';
import { store } from '../store.js';
import { write } from '../questions.js';
import { picture, namePlates } from '../picture.js';
import { gridHTML } from '../grid.js';
import { sticker } from '../art/stickers.js';
import { threads } from '../weave.js';
import { month as inks } from '../main.js';

export const title = 'Make our calendar';
const WEEKS = [['weekends', 'Every other weekend', 'Weekdays in one home', '00001100000000'], ['monthly', '1st, 3rd and 5th weekend', 'Counted by the Friday', '00001100000000'], ['week', 'A week each', 'Seven nights, then swap', '00000001111111'], ['223', '2-2-3', 'Never more than three nights apart', '00110001100111'], ['2255', '2-2-5-5', 'The same weekdays every week', '00110000011111']];
const DAYS = [['thanks', 'Thanksgiving', 'thanks'], ['xmas', 'Christmas', 'christmas'], ['ny', 'New Year', 'newyear'], ['july', 'First half of July', 'summer'], ['mum', "Mother's Day", 'mother'], ['dad', "Father's Day", 'father']];
const monday = () => { const t = new Date(), dec = t.getMonth() === 11, d = dec ? dayOf(t.getFullYear() + 1, 1, 1) : dayOf(t.getFullYear(), t.getMonth() + 1, t.getDate()); return d + mod(7 - weekday(d), 7); };
export function render(el) {
  const start = monday(), y0 = civil(start).y, a = { a: '', b: '', child: '', born: `${y0 - 7}-03-14`, start: isoDate(start), time: '18:00', pattern: 'weekends', dinner: false, thanks: 'a', xmas: 'b', ny: 'a', july: '', mum: '', dad: '' }; let step = 0, plan = null, text = '';
  el.innerHTML = '<section class="top"></section><section class="asks" aria-live="off"></section><section class="grid" aria-label="Your first month, filling in as you answer"></section>';
  const top = $('.top', el), asks = $('.asks', el), pic = picture(top, { homes: 2 }), c = civil(start); inks(c.m - 1);
  const plates = namePlates(top, ['One home', 'Other home'], (h, i) => `<span>${h}</span>`); void plates; pic.set(c.m - 1);
  const names = () => ({ ...a, a: a.a.trim() || 'Home one', b: a.b.trim() || 'Home two', child: a.child.trim() || 'Your child' });
  const wrong = () => { const s = parseIso(a.start), b = parseIso(a.born), x = names(); return /["#]/.test(a.a + a.b + a.child) ? 'Names cannot have " or # in them.' : x.a.toLowerCase() === x.b.toLowerCase() ? 'The two homes need different names.' : !s || !b ? 'Both dates need filling in.' : civil(s.day).y - civil(b.day).y > 18 ? 'Your child is already 18 when this calendar starts.' : b.day > s.day ? 'The birthday has to be before the calendar starts.' : ''; };
  const Q = [
    () => `<h1>Who is this calendar for?</h1><div class="fields"><label>Your child<input class="hand1" type="text" data-k="child" maxlength="30" autocomplete="off" placeholder="Maya"></label><label>One home<input class="hand0 pa" type="text" data-k="a" maxlength="30" autocomplete="off" placeholder="Ana"></label><label>The other home<input class="hand1 pb" type="text" data-k="b" maxlength="30" autocomplete="off" placeholder="Ben"></label></div>`,
    () => `<h1>What does an ordinary fortnight look like?</h1><div class="weeks" role="radiogroup" aria-label="An ordinary two weeks">${WEEKS.map(([k, t, d, s]) => `<label class="week"><input type="radio" name="pattern" value="${k}" ${k === a.pattern ? 'checked' : ''}><b>${t}</b><small>${d}</small><span class="mini" aria-hidden="true">${[...s].map(h => `<i data-h="${h}"></i>`).join('')}</span></label>`).join('')}</div><label class="tick" ${['weekends', 'monthly'].includes(a.pattern) ? '' : 'hidden'}><input type="checkbox" data-k="dinner" ${a.dinner ? 'checked' : ''}> Add a Wednesday dinner with ${esc(names().b)}, 4 pm to 7:30 pm</label>`,
    () => `<h1>When does it start?</h1><div class="fields"><label>First day of the calendar<input type="date" data-k="start"></label><label>Usual handover<input type="time" data-k="time"></label><label>${esc(a.child.trim() || 'Your child')} was born<input type="date" data-k="born"></label></div><p>The calendar runs until ${esc(a.child.trim() || 'your child')} is 18.</p>`,
    () => { const yr = parseIso(a.start) ? civil(parseIso(a.start).day).y : y0, N = names(), half = a.xmas && a.ny ? (a.xmas === a.ny ? `${esc(at(N[a.xmas]))} for both this winter, then the other home next winter.` : `Each home gets one of them every winter.`) : ''; return `<h1>And the big days?</h1><div class="bigs">${DAYS.map(([k, t, id]) => { const fixed = k === 'mum' || k === 'dad', w = k === 'ny' ? yr + 1 : yr; return `<fieldset class="big"><legend>${sticker(id)}<span>${t}</span></legend><div class="pick">${[['a', N.a], ['b', N.b], ['', 'Skip']].map(([v, l]) => `<label ${v ? `data-h="${v === 'a' ? 0 : 1}"` : ''}><input type="radio" name="${k}" value="${v}" ${a[k] === v ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div><small>${a[k] ? (fixed ? 'every year' : `in ${w}, then taking turns`) : 'an ordinary day'}</small></fieldset>`; }).join('')}</div>${half ? `<p>Christmas and New Year: ${half}</p>` : ''}`; },
  ];
  const nextWords = ['Now an ordinary fortnight', 'Now the dates', 'Now the big days', 'Hang it up'];
  function draw(focus) {
    asks.innerHTML = `<form novalidate>${Q[step]()}<p class="oops" role="alert"></p><div class="acts">${step ? '<button type="button" class="btn quiet" id="backq">Back</button>' : ''}<button class="btn" id="nextq">${nextWords[step]}</button><span class="count">${step + 1} of ${Q.length}</span></div></form>`;
    for (const i of $$('input[data-k]', asks)) if (i.type !== 'checkbox') i.value = a[i.dataset.k]; $('form', asks).onsubmit = e => { e.preventDefault(); next(); }; if ($('#backq', asks)) $('#backq', asks).onclick = () => { step--; draw(true); };
    $('form', asks).oninput = e => { const t = e.target; if (t.type === 'radio') { a[t.name] = t.value; if (step === 3 || t.name === 'pattern') { const v = t.value, nm = t.name; draw(); $(`input[name="${nm}"][value="${v}"]`, asks)?.focus(); } } else if (t.type === 'checkbox') a[t.dataset.k] = t.checked; else a[t.dataset.k] = t.value; fill(); };
    if (focus) { const h = $('h1', asks); h.tabIndex = -1; h.focus({ preventScroll: true }); scrollTo(0, 0); } fill();
  }
  function fill() {
    const bad = wrong(); $('.oops', asks).textContent = bad; $('#nextq', asks).disabled = !!bad; const N = names(); [N.a, N.b].forEach((h, i) => { const s = $(`.plate[data-h="${i}"] span`, top); if (s) s.textContent = a[i ? 'b' : 'a'].trim() ? at(h) : i ? 'Other home' : 'One home'; }); if (bad) return;
    text = write(N); const p = compile(text); if (!p.children) return; plan = p; const k = civil(p.model.from / 1440); inks(k.m - 1); pic.set(k.m - 1); $('.grid', el).innerHTML = gridHTML(p, { y: k.y, m: k.m, sunday: store.sunday, live: false });
  }
  function next() { if (wrong()) return; if (step === 0 && (!a.a.trim() || !a.b.trim() || !a.child.trim())) { const m = !a.child.trim() ? 'child' : !a.a.trim() ? 'a' : 'b'; $('.oops', asks).textContent = m === 'child' ? 'Write a name for your child. A nickname is fine.' : 'Write a name for each home.'; $(`[data-k="${m}"]`, asks).focus(); return; } if (step < Q.length - 1) { step++; draw(true); return; } done(); }
  function done() {
    open(text); const p = S.plan, t = threads(p), kid = p.model.children[0].name; inks(S.m - 1);
    asks.innerHTML = `<div class="hung"><h1 tabindex="-1">${esc(kid)}’s calendar is up.</h1><p>${p.ok ? `We checked all ${n(t.nights.length)} nights until ${esc(kid)} is 18. Every one has one home.` : 'Something still needs sorting out.'} It is saved in this browser.</p><div class="acts"><a class="btn big" href="#/">See the calendar</a><a class="btn quiet" href="#/days">Add more big days</a><a class="btn quiet" href="#/take">Print it</a></div></div>`; $('h1', asks).focus();
    pic.set(S.m - 1, { dark: true, lit: [0, 1], date: p.model.from / 1440 });
  }
  draw(); setTimeout(() => $('[data-k="child"]', asks)?.focus({ preventScroll: true }), 60); return () => pic.stop();
}
