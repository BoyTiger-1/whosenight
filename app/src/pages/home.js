import { compile, applyEdits } from '@night';
import { $, n, codeHTML, legend } from '../util.js';
import { weave, threads, describe } from '../weave.js';
import { winters } from '../winters.js';
import { example } from '../store.js';
import forms from '../data/forms.json';

export const title = '';
export function render(el) {
  const loose = example('start-here'), a = compile(loose), tight = applyEdits(loose, a.diagnostics.find(d => d.code === 'N301').fixes[0].edits), b = compile(tight), line = 'Holidays beat Weekends, Wednesday dinner';
  const A = threads(a), B = threads(b), bad = A.clash.reduce((k, c) => k + (c === 1), 0), total = A.nights.length; let fixed = false;
  el.innerHTML = `
  <section class="hero">
    <h1>Every night, one home.</h1>
    <div class="under">
      <p class="lead">Whosenight is a small language for shared custody schedules. You write who has the child and when. The compiler checks every night until they are grown.</p>
      <div class="state" aria-live="polite"><p class="count"><b>${n(bad)}</b> <span>days have two homes. The plan is missing one line.</span></p>
        <button class="line" aria-pressed="false"><i aria-hidden="true">+</i><code>${codeHTML(line, a.model.homes)}</code></button></div>
    </div>
    <div class="cloth"></div>
    <div class="read"><p class="say"></p><label class="slide"><span>Pick a night</span><input type="range" min="0" max="${total - 1}" value="720"></label>${legend(a.model)}</div>
  </section>
  <section class="form">
    <div class="formtext"><h2>One sentence in a court form, read two ways</h2>
      <blockquote>“In odd-numbered years: … New Year's Day: This holiday period shall commence at noon on December 27 …”</blockquote>
      <p>The holiday is in January. It starts in December. So which year is odd?</p>
      <div class="pick" role="group" aria-label="Which year counts"><button aria-pressed="true" data-k="byDecember">The year of December 27</button><button aria-pressed="false" data-k="byNewYear">The year of New Year's Day</button></div>
      <p class="verdict" aria-live="polite"></p>
      <p class="src">From a holiday schedule published for Nebraska's third judicial district. Ordinary weekends and school dates are our example. <a href="#/forms">See the test</a></p></div>
    <div class="wins"></div>
  </section>
  <section class="write">
    <h2>A plan you can read out loud</h2>
    <pre class="code big" tabindex="0" aria-label="Example rules">${codeHTML(`rule Christmas\n  with Ana in even years, Ben in odd years\n  every year from Dec 23 to Dec 26\n\nHolidays beat Weekends\n\nexpect Christmas Day alternates`, a.model.homes)}</pre>
    <ol class="does"><li><b>Rules</b> say who and when.</li><li><b>Beats</b> says which rule wins when two disagree. Leave it out and the compiler names the first night it matters.</li><li><b>Expect</b> is a promise. The compiler checks it against all ${n(total)} nights.</li></ol>
  </section>
  <section class="ways"><a href="#/start"><b>Answer a few questions</b><span>Get a first plan in under a minute</span></a><a href="#/plan"><b>Open the editor</b><span>Write, check, share, and export to a calendar</span></a><a href="#/learn"><b>Take the lessons</b><span>Ten short exercises, no programming needed</span></a></section>`;
  const say = $('.say', el), slider = $('.slide input', el), cloth = weave($('.cloth', el), { tall: true, slits: 6, onPick: d => show(d), onHover: d => { if (d !== null) show(d); } });
  cloth.set(A, false); const show = (d) => { const p = fixed ? b : a; say.textContent = describe(p, 0, d); slider.value = d - A.first; slider.setAttribute('aria-valuetext', say.textContent); cloth.pick(d); };
  slider.oninput = () => show(A.first + +slider.value); show(A.first + A.clash.findIndex(c => c === 1));
  const btn = $('.line', el); btn.onclick = () => {
    fixed = !fixed; cloth.set(fixed ? B : A); btn.setAttribute('aria-pressed', fixed); $('i', btn).textContent = fixed ? '−' : '+'; $('.count', el).innerHTML = fixed ? `<b>0</b> <span>days have two homes. All ${n(total)} nights are settled.</span>` : `<b>${n(bad)}</b> <span>days have two homes. The plan is missing one line.</span>`; show(A.first + +slider.value);
  };
  const w = winters($('.wins', el), forms.newYear), verdict = $('.verdict', el), pick = k => { w.show(k); for (const x of el.querySelectorAll('.pick button')) x.setAttribute('aria-pressed', x.dataset.k === k); verdict.textContent = k === 'byDecember' ? 'Each winter is shared: one home has Christmas, the other has New Year.' : `Now one home has the whole winter break, and the next year it has none. ${forms.newYear.changed} nights moved, and not a word of the form changed.`; };
  for (const x of el.querySelectorAll('.pick button')) x.onclick = () => pick(x.dataset.k); pick('byDecember');
  return () => { cloth.stop(); };
}
