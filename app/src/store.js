// Everything stays in this browser.
const files = import.meta.glob('../../examples/*.night', { query: '?raw', import: 'default', eager: true });
const text = n => files[`../../examples/${n}.night`];
export const EXAMPLES = [
  ['start-here', 'The starter plan, with one line missing'], ['rivera', 'Every other weekend, dinners and holidays'], ['alternating-weeks', 'Alternating weeks, with a Thursday tea'], ['2-2-3', 'A 2-2-3 rotation for two children'],
  ['school-and-summer', 'One pattern for term, another for summer'], ['grandma', 'Three homes, because of night shifts'], ['eid', 'Holidays that move with the moon'], ['nebraska-form', 'A published court form from Nebraska'], ['texas-standard', 'The Texas standard possession order'],
].map(([id, about]) => ({ id, about, source: text(id) }));
export const example = id => EXAMPLES.find(e => e.id === id)?.source;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(`whosenight.${k}`)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(`whosenight.${k}`, JSON.stringify(v)); return true; } catch { return false; } };
const str = v => (typeof v === 'string' ? v : null);
export const store = {
  get has() { return str(read('current', null)) !== null; }, get sunday() { return read('sunday', false) === true; }, set sunday(v) { write('sunday', v); }, get swaps() { const l = read('swaps', []); return Array.isArray(l) ? l.filter(x => x && typeof x.text === 'string') : []; }, addSwap(x) { write('swaps', [x, ...this.swaps].slice(0, 30)); },
  get current() { return str(read('current', null)) ?? example('start-here'); }, set current(v) { write('current', v); },
  get agreed() { return str(read('agreed', null)); }, set agreed(v) { write('agreed', v); },
  get plans() { const p = read('plans', []); return Array.isArray(p) ? p.filter(x => x && typeof x.source === 'string' && typeof x.name === 'string') : []; },
  keep(name, source) { const list = this.plans.filter(p => p.name !== name); list.unshift({ name, source, at: Date.now() }); return write('plans', list.slice(0, 50)); },
  drop(name) { write('plans', this.plans.filter(p => p.name !== name)); },
  get lessons() { const l = read('lessons', []); return Array.isArray(l) ? l : []; }, passed(i) { write('lessons', [...new Set([...this.lessons, i])]); },
};
