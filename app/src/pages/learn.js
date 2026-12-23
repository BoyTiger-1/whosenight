import { compile } from '@night';
import { $, $$, esc, calm } from '../util.js';
import { weave, threads } from '../weave.js';
import { createEditor } from '../editor.js';
import { store } from '../store.js';
import { LESSONS } from '../lessons.js';
export const title = 'Lessons';
export function render(el, query) {
  let i = Math.min(LESSONS.length - 1, Math.max(0, (parseInt(query.get('n'), 10) || (LESSONS.findIndex((_, k) => !store.lessons.includes(k)) + 1) || 1) - 1)), stop = () => {};
  const draw = focus => {
    stop(); const l = LESSONS[i]; let plan = null, won = false;
    el.innerHTML = `<div class="lesson"><section class="ltext"><nav class="pips" aria-label="Lessons">${LESSONS.map((x, k) => `<button data-i="${k}" class="${store.lessons.includes(k) ? 'done' : ''}" ${k === i ? 'aria-current="step"' : ''} aria-label="Lesson ${k + 1}, ${esc(x.title)}${store.lessons.includes(k) ? ', done' : ''}"></button>`).join('')}</nav><h1 tabindex="-1">${l.title}</h1>${l.text.map(t => `<p>${t}</p>`).join('')}<p class="goal">${esc(l.goal)}</p><p class="hintline" hidden>${esc(l.hint)}</p><div class="lnav"><button class="btn" id="next" ${store.lessons.includes(i) ? '' : 'disabled'}>${i === LESSONS.length - 1 ? 'Open the editor' : 'Next lesson'}</button><button class="plain" id="hint">Give me a hint</button><button class="plain" id="reset">Start over</button></div></section>
      <section class="lwork" aria-label="Exercise"><div id="ed"></div><div class="lsay" role="status"></div><div class="cloth"></div></section></div>`;
    const cloth = weave($('.cloth', el), { tall: true }), ed = createEditor($('#ed', el), { doc: l.start, small: true, plan: () => plan, label: 'Exercise', onChange: t => check(t) });
    function check(t) {
      plan = compile(t); ed.show(plan); if (plan.children) cloth.set(threads(plan)); const say = $('.lsay', el), e = plan.diagnostics.find(d => d.severity !== 'note'), ok = l.done(plan);
      if (ok && !won) { won = true; store.passed(i); $('#next', el).disabled = false; $(`[data-i="${i}"]`, el).classList.add('done'); } $('.lwork', el).classList.toggle('won', ok);
      say.innerHTML = ok ? `<b>That's it.</b>${i === LESSONS.length - 1 ? 'You have finished all ten. You can read and write a whole plan now.' : 'Every night has one home.'}` : e ? `<b>${esc(e.message)}</b>${esc(e.notes[0] ?? '')}` : '<b>Not there yet.</b>The plan has no mistakes, but it does not do what the goal says.';
    }
    check(l.start); stop = () => { cloth.stop(); ed.stop(); };
    $('#next', el).onclick = () => { if (i === LESSONS.length - 1) location.hash = '#/plan'; else { i++; draw(true); } }; $('#hint', el).onclick = () => { $('.hintline', el).hidden = false; }; $('#reset', el).onclick = () => { ed.set(l.start); check(l.start); };
    for (const b of $$('.pips button', el)) b.onclick = () => { i = +b.dataset.i; draw(true); }; if (focus) { scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); $('h1', el).focus(); }
  };
  draw(false); return () => stop();
}
