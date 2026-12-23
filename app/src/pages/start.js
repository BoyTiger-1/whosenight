import { compile, isoDate, dayOf, weekday, parseIso, civil } from '@night';
import { $, $$, esc, n, codeHTML, COLOURS } from '../util.js';
import { weave, threads } from '../weave.js';
import { store } from '../store.js';
import { write } from '../questions.js';

export const title = 'Start';
const PATTERNS = [
  ['weekends', 'Every other weekend', 'Weekdays in one home', '00001100000000'], ['monthly', '1st, 3rd and 5th weekend', 'Counted by the Friday', '00001100000000'],
  ['week', 'Alternating weeks', 'Seven nights each', '00000001111111'], ['223', '2-2-3', 'Never more than three nights apart', '00110001100111'], ['2255', '2-2-5-5', 'The same weekdays every week', '00110000011111'],
];
// The next Monday. In December, the first one of January, so the first row is a whole year.
const today = () => { const t = new Date(), dec = t.getMonth() === 11, d = dec ? dayOf(t.getFullYear() + 1, 1, 1) : dayOf(t.getFullYear(), t.getMonth() + 1, t.getDate()); return d + ((7 - weekday(d)) % 7); };
export function render(el) {
  const start = today(), y = civil(start).y, a = { a: 'Ana', b: 'Ben', child: 'Maya', born: `${y - 7}-03-14`, start: isoDate(start), time: '18:00', pattern: 'weekends', dinner: false, thanks: 'a', xmas: 'b', ny: 'a', july: '', mum: '', dad: '' };
  const select = (k, l) => `<select data-k="${k}" aria-label="${l}"><option value="">Leave it out</option><option value="a">a</option><option value="b">b</option></select>`;
  el.innerHTML = `<div class="ask"><form class="qs" novalidate><h1>A first plan in a minute</h1>
    <fieldset class="q"><legend>Who is it for?</legend><div class="fields"><label>First home<input type="text" data-k="a" maxlength="30" autocomplete="off"></label><label>Second home<input type="text" data-k="b" maxlength="30" autocomplete="off"></label><label>Child<input type="text" data-k="child" maxlength="30" autocomplete="off"></label><label>Born<input type="date" data-k="born"></label><label>The plan starts<input type="date" data-k="start"></label><label>Usual handover<input type="time" data-k="time"></label></div></fieldset>
    <fieldset class="q"><legend>An ordinary two weeks</legend><div class="pats">${PATTERNS.map(([k, t, d, s]) => `<label><input type="radio" name="pattern" value="${k}"${k === a.pattern ? ' checked' : ''}><span><b>${t}</b><small>${d}</small></span><span class="strip" aria-hidden="true">${[...s].map(h => `<i style="background:${COLOURS[h]}"></i>`).join('')}</span></label>`).join('')}<label id="din"><input type="checkbox" data-k="dinner"><span><b>Add a Wednesday dinner</b><small>16:00 to 19:30 with the second home</small></span></label></div></fieldset>
    <fieldset class="q"><legend>Holidays that take turns</legend><table class="hols"><tr><th>Thanksgiving</th><td>${select('thanks', 'Thanksgiving')}</td></tr><tr><th>Christmas</th><td>${select('xmas', 'Christmas')}</td></tr><tr><th>New Year<small id="nyhint"></small></th><td>${select('ny', 'New Year')}</td></tr><tr><th>First half of July</th><td>${select('july', 'First half of July')}</td></tr></table></fieldset>
    <fieldset class="q"><legend>Days that never move</legend><table class="hols"><tr><th>Mother's Day</th><td>${select('mum', "Mother's Day")}</td></tr><tr><th>Father's Day</th><td>${select('dad', "Father's Day")}</td></tr></table></fieldset></form>
    <aside class="live" aria-label="Your plan so far"><div class="livein"><div class="verd" role="status"></div><div class="half"><div class="cloth"></div></div><div class="plan"><button class="btn" id="go">Open it in the editor</button><button class="quiet" id="text" aria-pressed="false">Show the text</button></div></div></aside></div>`;
  const half = $('.half', el); let cloth = weave($('.cloth', el), { tall: true }), text = '', shown = false, got = null;
  function update() {
    for (const s of $$('.hols select', el)) { const y0 = parseIso(a.start) ? civil(parseIso(a.start).day).y : y, o = s.options, k = s.dataset.k, fixed = k === 'mum' || k === 'dad', yr = k === 'ny' ? y0 + 1 : y0; o[1].text = fixed ? a.a : `${a.a} in ${yr}`; o[2].text = fixed ? a.b : `${a.b} in ${yr}`; s.value = a[k]; }
    $('#din', el).hidden = !['weekends', 'monthly'].includes(a.pattern); const y0 = parseIso(a.start) ? civil(parseIso(a.start).day).y : y; $('#nyhint', el).textContent = a.xmas && a.ny ? (a.xmas === a.ny ? `Same home as Christmas ${y0}` : `The other home from Christmas ${y0}`) : '';
    const v = $('.verd', el), born = parseIso(a.born), start = parseIso(a.start), bad = !a.a.trim() || !a.b.trim() ? 'Both homes need a name.' : a.a.trim().toLowerCase() === a.b.trim().toLowerCase() ? 'The two homes need different names.' : !a.child.trim() ? 'The child needs a name.' : !born || !start ? 'Fill in both dates.' : civil(start.day).y - civil(born.day).y > 18 ? 'The child is already 18 when this plan starts.' : /["#]/.test(a.a + a.b + a.child) ? 'Names cannot contain " or #.' : ''; const go = $('#go', el); go.disabled = !!bad; if (bad) { v.className = 'verd'; v.innerHTML = `<b>${bad}</b>`; return; }
    text = write({ ...a, a: a.a.trim(), b: a.b.trim(), child: a.child.trim() }); const p = compile(text); if (!p.children) { v.innerHTML = `<b>One answer does not work yet.</b>${esc(p.diagnostics[0].message)}`; go.disabled = true; return; } got = p;
    const t = threads(p), w = p.diagnostics.find(d => d.severity !== 'note'); v.className = 'verd'; v.innerHTML = `<b>${p.ok ? `All ${n(t.nights.length)} nights have one home.` : 'Something still clashes.'}</b>${w ? esc(w.message) : `${esc(a.a)} has ${n([...t.nights].filter(h => h === 0).length)}, ${esc(a.b)} has ${n([...t.nights].filter(h => h === 1).length)}.`}`; if (shown) $('.code', el).innerHTML = codeHTML(text, p.model.homes); else cloth.set(t);
  }
  el.querySelector('form').onsubmit = e => e.preventDefault(); el.querySelector('form').oninput = e => { const t = e.target; if (t.name === 'pattern') a.pattern = t.value; else if (t.type === 'checkbox') a[t.dataset.k] = t.checked; else a[t.dataset.k] = t.value; update(); };
  for (const i of $$('input[data-k]', el)) if (i.type !== 'checkbox') i.value = a[i.dataset.k];
  $('#text', el).onclick = e => { shown = !shown; e.target.textContent = shown ? 'Show the nights' : 'Show the text'; e.target.setAttribute('aria-pressed', shown); cloth.stop(); half.innerHTML = shown ? '<pre class="code" tabindex="0"></pre>' : '<div class="cloth"></div>'; if (!shown) cloth = weave($('.cloth', el), { tall: true }); update(); };
  $('#go', el).onclick = () => { if (!got) return; const old = store.current; if (old && old !== text) store.keep(`${compile(old).model.plan} (before)`, old); store.current = text; location.hash = '#/plan'; }; update(); return () => cloth.stop();
}
