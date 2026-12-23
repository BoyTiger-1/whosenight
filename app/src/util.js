import { lex, STATEMENTS, CLAUSES, compile, WEEKDAYS, MONTHS } from '@night';
export const COLOURS = ['#ee5f95', '#006e4d', '#3d8ce0', '#b06a00', '#7d55d6', '#5f7f1a'];
export const TWO = '#ffe100';
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const n = x => x.toLocaleString('en-US');
export const homeName = (model, h) => (h >= 0 ? model.homes[h] : h === -2 ? 'two homes' : 'no home');

const KEY = new Set([...STATEMENTS, ...CLAUSES, 'until', 'born', 'at', 'to', 'in', 'then', 'beats', 'beat', 'has', 'least', 'most', 'of', 'nights', 'each', 'year', 'years', 'even', 'odd', 'week', 'weeks', 'month', 'alternates', 'away', 'row', 'and', 'before', 'after', 'the', 'other', 'home', 'handovers', 'between', 'is', 'a', 'together', 'children', 'days', 'last']);
const DAYS = new Set([...WEEKDAYS, ...MONTHS, ...MONTHS.map(m => m.slice(0, 3))].map(s => s.toLowerCase()));
/** Pieces of a source text: [start, end, class]. Shared by the editor and the static code blocks. */
export function pieces(source, homes = []) {
  const out = [], low = homes.map(h => h.toLowerCase().split(' ')); let offset = 0, nameLine;
  for (const line of source.split('\n')) {
    const { tokens, comment } = lex(line, offset); nameLine = /^\s*(plan|rule|dates|because)\b/i.exec(line);
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i], w = t.text.toLowerCase(), hit = nameLine ? -1 : low.findIndex(h => h.every((p, k) => tokens[i + k]?.text.replace(/^"|"$/g, '').toLowerCase() === p || (h.length === 1 && tokens[i + k]?.value.toLowerCase() === p)));
      if (hit >= 0) { const end = tokens[i + low[hit].length - 1]?.end ?? t.end; out.push([t.start, end, `home h${hit}`]); i += low[hit].length - 1; } else if (nameLine && i) out.push([t.start, t.end, nameLine[1].toLowerCase() === 'because' ? 'said' : 'name']); else if (['date', 'time', 'number', 'ordinal'].includes(t.kind) || DAYS.has(w) || w === 'noon') out.push([t.start, t.end, 'num']); else if (t.kind === 'word' && (KEY.has(w) || (w === 'day' && !i))) out.push([t.start, t.end, i === 0 || /beats?$/.test(w) ? 'key first' : 'key']);
    }
    if (comment) out.push([comment.start, comment.end, 'note']); offset += line.length + 1;
  }
  return out;
}
export function codeHTML(source, homes = compile(source).model.homes, marks = []) {
  let html = '', at = 0; const all = [...pieces(source, homes)];
  for (const [a, b, c] of all) { html += esc(source.slice(at, a)); html += `<span class="${c}">${esc(source.slice(a, b))}</span>`; at = b; }
  html += esc(source.slice(at)); void marks; return html;
}
export const legend = model => `<ul class="legend" aria-label="Colours">${model.homes.map((h, i) => `<li><i style="background:${COLOURS[i]}"></i>${esc(h)}</li>`).join('')}</ul>`;

// Plans travel in the link itself: deflate, then base64url. Nothing is uploaded.
const pipe = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
export async function pack(text) { const b = await pipe(new TextEncoder().encode(text), new CompressionStream('deflate-raw')); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export async function unpack(s) {
  if (s.length > 60000) throw new Error('This link is too long to be a plan.');
  const raw = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 100000) { reader.cancel(); throw new Error('This plan is too big.'); } parts.push(value); }
  const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return new TextDecoder('utf-8', { fatal: true }).decode(all);
}
export function save(name, text, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
export async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';
let timer; export function say(text) { let el = $('#say'); if (!el) { el = document.createElement('div'); el.id = 'say'; el.setAttribute('role', 'status'); document.body.append(el); } el.textContent = text; el.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => el.classList.remove('on'), 3200); }
