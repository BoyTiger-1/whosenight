import { repair } from '@night';
onmessage = e => { const r = repair(e.data, { limit: 5000 }); postMessage({ tried: r.tried, ok: r.base.ok, readable: !!r.base.children, found: r.found.map(f => ({ source: f.source, steps: f.steps, moved: f.moved })) }); };
