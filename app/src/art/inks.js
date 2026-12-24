// The inks each month is printed in, and the pens the family writes with.
export const PENS = ['#c22c22', '#1b4fb5', '#1c7443', '#7d3aa3', '#99500a', '#0b7078'];
export const MARKER = '#ffe414';
const M = (paper, ink, sky, cut, sun, far, farCut, mid, midCut, hill, hillCut, water, waterCut, leaf, leafCut, pine, pineCut, more = {}) => ({ paper, ink, sky, cut, sun, far, farCut, mid, midCut, hill, hillCut, water, waterCut, leaf, leafCut, pine, pineCut, ...more });
export const INKS = [
  M('#e3eef6', '#12283f', '#9fc6de', '#cfe5f0', '#fff6cf', '#5c84aa', '#e9f3f9', '#3b628c', '#7fa3c4', '#f6fafc', '#b3cde0', '#8dbbd6', '#dcedf5', null, null, '#1c425e', '#7ea6c0', { snow: 1, fall: 'snow' }),
  M('#f0e4f0', '#2d1d47', '#dcb4cd', '#f0d8e6', '#fffaf0', '#8b76aa', '#eadff2', '#66558d', '#a392c4', '#f1eff7', '#bdb3d6', '#a9a5cf', '#e4e0f2', null, null, '#3b3266', '#8f83b8', { snow: 1, bloom: 'snowdrop', fall: 'snow' }),
  M('#e2eed3', '#15352d', '#a9cfc4', '#dbece2', '#fff3b8', '#6b9896', '#b9d5cd', '#47786a', '#85b09a', '#8db565', '#c8dd98', '#7fb7bb', '#cfe7e2', '#b9c84e', '#e8ec9c', '#1f4f45', '#77a68d', { bloom: 'daffodil', fall: 'rain' }),
  M('#fbdce5', '#481839', '#84cce0', '#c6eaf1', '#fff6c9', '#7aa4cb', '#cfe2f0', '#4f9a82', '#92cbaa', '#76bd76', '#c3e6a2', '#63b3d2', '#c9eaf3', '#f387ab', '#ffd6e2', '#23614f', '#7db897', { bloom: 'tulip', fall: 'petal' }),
  M('#dcf1c8', '#113a2a', '#66bee6', '#b4e1f5', '#fff2a3', '#568fc0', '#b4d6ec', '#35936a', '#82cb93', '#48ab5c', '#a9df7d', '#4aa9d8', '#bfe6f5', '#2d8c49', '#a2da6d', '#175440', '#6bb287', { bloom: 'daisy', fall: 'seed' }),
  M('#d5edc6', '#133c33', '#f8bf45', '#ffdf86', '#fff7d6', '#58a59c', '#b7ddc9', '#2a8877', '#79c1a4', '#369b58', '#a4d96c', '#3fa7b5', '#b3e2de', '#1f7d4a', '#8dcf65', '#114a3f', '#5ea588', { bloom: 'poppy' }),
  M('#ffe28f', '#4b1338', '#fb8758', '#ffbd86', '#fff0a6', '#c74e79', '#f2a0ae', '#833d84', '#bf7bb4', '#eeb036', '#ffdc7e', '#2faec0', '#a5e4e2', '#3a7c5b', '#93c778', '#4b2a63', '#a06ea8', { bloom: 'sunflower' }),
  M('#ffdd80', '#3c2507', '#58b0da', '#a9dbee', '#fff3ae', '#6b8cc0', '#bcd0ea', '#3a8566', '#86bf92', '#eeb02a', '#ffe28a', '#3f9fcb', '#b7e2f2', '#2b7a4c', '#90c66a', '#1a5240', '#6ca986', { bloom: 'wheat', bales: 1 }),
  M('#f9dabd', '#43201b', '#f5b293', '#ffdcc5', '#fff4d0', '#b16a7c', '#e4b0b0', '#76555c', '#ae8a86', '#b6a03b', '#e6d57e', '#6fa3ac', '#cfe3de', '#6d8d34', '#c0cf6c', '#3b4d3c', '#8b9c74', { bloom: 'aster', apples: 1, fall: 'leaf' }),
  M('#ffcb8a', '#3b160b', '#3b8c96', '#8ac6c4', '#ffeaa6', '#2b6676', '#7fb0b2', '#a2461f', '#dd8648', '#de7f29', '#ffbf60', '#2f7f92', '#93cbcb', '#d63f1f', '#ffae42', '#23413f', '#7d9a79', { bloom: 'pumpkin', fall: 'leaf' }),
  M('#dde2e8', '#1f2630', '#bcc3cd', '#e3e7eb', '#fffbe6', '#7b8799', '#b9c2ce', '#555f70', '#8d98a8', '#a68b5b', '#d7c28f', '#7d96a8', '#ccd8df', null, null, '#2f3d45', '#7f929a', { bloom: 'grass', geese: 1, fall: 'leaf' }),
  M('#e6f2ef', '#0e302b', '#efb7a9', '#fbe1d7', '#fffbe8', '#7d9fba', '#eef5f8', '#2a665d', '#74a99b', '#fdfefe', '#b9d2da', '#8db9c9', '#dfeef2', null, null, '#125040', '#76aa93', { snow: 1, lights: 1, fall: 'snow' }),
];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => `#${a.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
/** The same block printed again in indigo: how the picture turns to night. */
const over = c => { const x = rgb(c); return mix(hex([x[0] * .34, x[1] * .42, x[2] * .74]), '#0f1640', .3); };
export const night = k => { const o = {}; for (const [n, v] of Object.entries(k)) o[n] = typeof v === 'string' && v[0] === '#' && !['paper', 'ink'].includes(n) ? over(v) : v; o.sky = mix('#18225f', k.sky, .1); o.cut = mix('#4159b4', k.cut, .16); o.sun = '#fff2c2'; o.far = mix(o.far, '#1b2766', .35); o.dark = 1; return o; };
