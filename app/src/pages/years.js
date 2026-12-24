import { civil, dayOf, daysIn, isLeap, totals, HOLIDAYS, MONTHS, DAY, longDate, diff } from '@night';
import { $, $$, esc, n, calm } from '../util.js';
import { S, show, nightOf, firstDay, lastDay, at } from '../state.js';
import { rings, slot } from '../art/rings.js';
import { sticker } from '../art/stickers.js';
export const title = 'Years';
const PICKS = [['christmas', 'Christmas Day'], ['thanks', 'Thanksgiving'], ['newyear', "New Year's Eve"], ['mother', "Mother's Day"], ['father', "Father's Day"], ['halloween', 'Halloween']];
export function render(el) {
  const born = () => S.plan.model.children[S.child].born; let pick = ['christmas', 'Christmas Day'], at0 = 0; void diff;
  el.innerHTML = `<section class="trunk"><canvas aria-hidden="true"></canvas>${MONTHS.map((m, i) => { const a = (i + .5) / 12 * Math.PI * 2; return `<span class="mo" aria-hidden="true" style="--dx:${Math.sin(a).toFixed(3)};--dy:${(-Math.cos(a)).toFixed(3)}">${m.slice(0, 3)}</span>`; }).join('')}<label class="spin"><span>Turn to a day of the year</span><input type="range" min="0" max="365"></label></section>
    <section class="who"><h1></h1><div class="picks" role="group" aria-label="A big day"></div><ol class="each"></ol></section><section class="sums"></section>`;
  const ring = rings($('canvas', el), { onTurn: s => { pick = null; at0 = s; draw(); } });
  const inYear = y => { if (pick) { if (pick[0] === 'birthday') { const b = civil(born()); return dayOf(y, b.m, Math.min(b.d, daysIn(y, b.m))); } return HOLIDAYS[pick[1]](y); } const c = civil(dayOf(2028, 1, 1) + at0); return c.m === 2 && c.d === 29 && !isLeap(y) ? null : dayOf(y, c.m, c.d); };
  function draw() {
    const m = S.plan.model, kid = m.children[S.child].name, a = civil(firstDay()).y, b = civil(lastDay()).y, c0 = civil(dayOf(2028, 1, 1) + at0); if (pick) at0 = slot(inYear(a)); ring.turn(at0); $('.spin input', el).value = at0;
    const c = civil(dayOf(2028, 1, 1) + at0), name = pick ? pick[1].replace(' Day', pick[0] === 'christmas' ? '' : ' Day') : `${c0.d} ${MONTHS[c0.m - 1]}`; $('.spin input', el).setAttribute('aria-valuetext', `${c.d} ${MONTHS[c.m - 1]}`);
    $('h1', el).textContent = pick?.[0] === 'birthday' ? `Who has ${pick[1]}?` : `Who has ${name}?`;
    $('.picks', el).innerHTML = [...PICKS, ...(born() !== null ? [['birthday', `${kid}’s birthday`]] : [])].map(([id, t]) => `<button data-id="${id}" data-t="${esc(t)}" aria-pressed="${pick?.[0] === id}" title="${esc(t)}">${sticker(id)}<span class="sr">${esc(t)}</span></button>`).join('');
    const count = m.homes.map(() => 0), rows = []; for (let y = a; y <= b; y++) { const d = inYear(y); if (d === null || d < firstDay() || d > lastDay()) continue; const x = nightOf(d); if (x.home >= 0) count[x.home]++; const age = born() === null ? '' : `age ${y - civil(born()).y - (dayOf(y, civil(born()).m, Math.min(civil(born()).d, daysIn(y, civil(born()).m))) > d ? 1 : 0)}`; rows.push(`<li><button data-d="${d}"><b>${y}</b><small>${age}</small><span class="felt ${x.home < 0 ? 'no' : `hand${x.home % 2}`}" ${x.home >= 0 ? `data-h="${x.home}"` : ''}>${x.home >= 0 ? esc(at(m.homes[x.home])) : x.home === -2 ? 'Both homes' : 'No home'}</span></button></li>`); }
    $('.each', el).innerHTML = rows.join('') || '<li>That day is outside this calendar.</li>'; for (const q of $$('.picks button', el)) q.onclick = () => { pick = [q.dataset.id, q.dataset.t]; draw(); $(`.picks [data-id="${q.dataset.id}"]`, el).focus(); }; for (const q of $$('[data-d]', el)) q.onclick = () => { show(+q.dataset.d); location.hash = '#/'; };
  }
  function sums() {
    const m = S.plan.model, t = totals(S.plan, S.child), kid = m.children[S.child].name, bad = S.two + S.none;
    $('.sums', el).innerHTML = `<h2>Is it fair?</h2>${bad ? `<p class="warnline">${n(bad)} days still need sorting out, so these counts can change. <a href="#/sort">Sort them out</a></p>` : ''}<div class="share">${m.homes.map((h, i) => (t.homes[i] ? `<div data-h="${i}" style="flex:${t.homes[i]}"><b>${(100 * t.homes[i] / t.nights).toFixed(1)}%</b><span class="hand${i % 2}">${esc(at(h))}, ${n(t.homes[i])} nights</span></div>` : '')).join('')}</div>
      <div class="facts"><p><b>${t.perWeek.toFixed(1)}</b> handovers a week, on average</p>${t.away.map((a, i) => (a.nights ? `<p><b>${a.nights} ${a.nights === 1 ? 'night' : 'nights'}</b> is the longest time away from ${esc(at(m.homes[i]))}. <button class="link" data-go="${a.from}">From ${longDate(a.from)}</button></p>` : '')).join('')}</div>
      <table class="tally"><caption>Nights in each year for ${esc(kid)}</caption><thead><tr><th scope="col">Year</th>${m.homes.map(h => `<th scope="col">${esc(at(h))}</th>`).join('')}<th scope="col"><span class="sr">Shares</span></th></tr></thead><tbody>${t.years.map(y => `<tr><th scope="row">${y.year}${y.full ? '' : ' <small>part of the year</small>'}</th>${y.nights.map(k => `<td>${k}</td>`).join('')}<td class="barcell"><div>${y.nights.map((k, i) => (k ? `<i data-h="${i}" style="width:${(100 * k / 366).toFixed(2)}%"></i>` : '')).join('')}</div></td></tr>`).join('')}</tbody></table>`;
    for (const q of $$('[data-go]', el)) q.onclick = () => { show(+q.dataset.go); location.hash = '#/'; };
  }
  const all = () => { if (!S.plan.children) return; ring.set(S.threads); sums(); draw(); }; $('.spin input', el).oninput = e => { pick = null; at0 = +e.target.value; draw(); }; all(); ring.grow(calm()); S.listeners.add(all); void DAY; return () => { S.listeners.delete(all); ring.stop(); };
}
