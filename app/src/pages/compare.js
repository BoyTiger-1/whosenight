import { compile, diff, longDate } from '@night';
import { $, esc, n, pack, unpack, copy, say, COLOURS } from '../util.js';
import { weave } from '../weave.js';
import { store, EXAMPLES } from '../store.js';
export const title = 'Compare';
/** Line by line difference, longest common subsequence. */
export function lines(a, b) {
  const A = a.trimEnd().split('\n'), B = b.trimEnd().split('\n'), T = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1)), out = [];
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  let i = 0, j = 0; while (i < A.length || j < B.length) if (i < A.length && j < B.length && A[i] === B[j]) { out.push([' ', A[i]]); i++; j++; } else if (j >= B.length || (i < A.length && T[i + 1][j] >= T[i][j + 1])) out.push(['-', A[i++]]); else out.push(['+', B[j++]]); return out;
}
export function render(el, query) {
  let cloth = null, dead = false; const pool = [];
  (async () => {
    if (query.get('a') && query.get('b')) { try { const [a, b] = await Promise.all([unpack(query.get('a')), unpack(query.get('b'))]); pool.push(['The agreed plan in this link', a], ['The suggested plan in this link', b]); } catch { say('This link is damaged. Your own plans are shown instead.'); } } if (dead) return;
    const linked = pool.length, current = store.current; if (store.agreed) pool.push(['Your agreed version', store.agreed]); pool.push(['The plan in your editor', current]); for (const p of store.plans) pool.push([p.name, p.source]); for (const x of EXAMPLES) pool.push([x.about, x.source]);
    let a = 0, b = 1; if (!linked && !store.agreed) { a = pool.findIndex(p => p[0] === EXAMPLES[1].about); b = 0; }
    const pick = (id, label, v) => `<label>${label}<select id="${id}">${pool.map(([t], i) => `<option value="${i}"${i === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    el.innerHTML = `<div class="versus"><h1 class="big" role="status"></h1><div class="pickers">${pick('a', 'From', a)}${pick('b', 'To', b)}<button class="btn" id="send">Copy a link to this comparison</button></div><p id="key"></p><div class="cloth"></div><div class="under2"><section><h2>Lines that changed</h2><pre class="code textdiff" tabindex="0" aria-label="Changed lines"></pre></section><section><h2>Nights that move</h2><p id="sum"></p><ul class="runs"></ul></section></div></div>`;
    cloth = weave($('.cloth', el), { tall: true });
    function draw() {
      const A = compile(pool[a][1]), B = compile(pool[b][1]), d = A.children && B.children ? diff(A, B) : null, h = $('h1', el), rows = lines(pool[a][1], pool[b][1]);
      let last = -9; $('.textdiff', el).innerHTML = rows.some(r => r[0] !== ' ') ? rows.map(([k, t], i) => { const near = rows.slice(Math.max(0, i - 2), i + 3).some(r => r[0] !== ' '); if (!near) return ''; const gap = i - last > 1 && last >= 0 ? '<span class="row">…</span>' : ''; last = i; return `${gap}<span class="row${k === '+' ? ' add' : k === '-' ? ' del' : ''}">${k} ${esc(t) || ' '}</span>`; }).join('') : 'The text is the same.';
      if (!d) { h.textContent = A.children && B.children ? 'These plans share no days.' : 'One of these plans cannot be read yet.'; for (const s of ['#sum', '#key', '.runs']) $(s, el).textContent = ''; $('.cloth', el).hidden = true; return; } $('.cloth', el).hidden = false;
      const names = B.model.homes, to = x => (x === null ? 7 : names.indexOf(x)), nights = new Int8Array(d.total).fill(6); for (const r of d.runs) for (let i = r.first; i <= r.last; i++) nights[i - d.from] = to(r.after); cloth.set({ first: d.from, nights, clash: new Uint8Array(d.total), colours: [...COLOURS, '#e3ebe7', '#ffe100'] });
      h.textContent = d.changed ? `${n(d.changed)} of ${n(d.total)} nights move.` : 'No night moves.'; $('#key', el).innerHTML = d.changed ? `<ul class="legend">${names.map((x, i) => `<li><i style="background:${COLOURS[i]}"></i>now ${esc(x)}</li>`).join('')}${d.moved.some(m => m.after === 'null') ? '<li><i style="background:#ffe100"></i>now two homes or none</li>' : ''}<li><i style="background:#e3ebe7"></i>unchanged</li></ul>` : '';
      $('#sum', el).textContent = d.moved.length ? `${d.moved.map(m => `${m.before === 'null' ? 'Not settled' : m.before} to ${m.after === 'null' ? 'not settled' : m.after}: ${n(m.nights)}`).join('. ')}.` : 'Both plans put the child in the same home every night.'; const show = d.runs.slice(0, 24); $('.runs', el).innerHTML = `${show.map(r => `<li><i style="background:${COLOURS[to(r.after)] ?? '#ffe100'}"></i> ${longDate(r.first)}${r.last > r.first ? `, ${r.last - r.first + 1} nights` : ''}: ${esc(r.before ?? 'not settled')} to ${esc(r.after ?? 'not settled')}</li>`).join('')}${d.runs.length > 24 ? `<li>and ${n(d.runs.length - 24)} more stretches</li>` : ''}`;
    }
    $('#a', el).onchange = e => { a = +e.target.value; draw(); }; $('#b', el).onchange = e => { b = +e.target.value; draw(); };
    $('#send', el).onclick = async () => { const url = `${location.href.split('#')[0]}#/compare?a=${await pack(pool[a][1])}&b=${await pack(pool[b][1])}`; if (await copy(url)) say('Link copied. Both plans are inside it.'); else prompt('Copy this link. Both plans are inside it.', url); }; draw();
  })();
  return () => { dead = true; cloth?.stop(); };
}
