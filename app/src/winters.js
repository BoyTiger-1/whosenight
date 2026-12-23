// Ten nights from Christmas Eve to 2 January, one row per winter.
import { COLOURS } from './util.js';
const DATES = [24, 25, 26, 27, 28, 29, 30, 31, 1, 2];
export function winters(el, data, names = ['Ana', 'Ben']) {
  el.innerHTML = `<div class="wgrid" role="table" aria-label="Winter nights by home"><div class="wrow head" role="row"><span role="columnheader">Night of</span>${DATES.map(d => `<span role="columnheader">${d}</span>`).join('')}</div>${data.byDecember.map(r => `<div class="wrow" role="row" data-w="${r.winter}"><span role="rowheader">${r.winter}</span>${DATES.map(() => '<i role="cell"></i>').join('')}</div>`).join('')}</div><p class="key">${names.map((n, i) => `<i style="background:${COLOURS[i]}"></i>${n}`).join(' ')}</p>`;
  return { show(k) { data[k].forEach((r, y) => { const cells = el.querySelectorAll(`[data-w="${r.winter}"] i`); [...r.nights].forEach((h, i) => { cells[i].style.transitionDelay = `${y * 35 + i * 14}ms`; cells[i].style.backgroundColor = COLOURS[h]; cells[i].textContent = names[h][0]; cells[i].style.color = h === '0' ? '#08261b' : '#fff'; cells[i].setAttribute('aria-label', names[h]); }); }); } };
}
