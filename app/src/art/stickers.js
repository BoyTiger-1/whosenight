// Die-cut stickers for the big days. Each is cut from flat inks on a 100 square.
const p = (f, d) => `<path fill="${f}" d="${d}"/>`, c = (f, x, y, r) => `<circle fill="${f}" cx="${x}" cy="${y}" r="${r}"/>`, l = (s, d, w = 3) => `<path fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2, i)).join(''), at = (x, y, r, a) => [(x + Math.cos(a) * r).toFixed(1), (y + Math.sin(a) * r).toFixed(1)];
const ray = (f, x, y, a, r1, r2, w) => { const [ax, ay] = at(x, y, r1, a - w), [bx, by] = at(x, y, r2, a), [cx, cy] = at(x, y, r1, a + w); return p(f, `M${ax} ${ay}L${bx} ${by}L${cx} ${cy}Z`); };
export const ART = {
  newyear: c('#1c2a6b', 50, 50, 42) + around(12, (a, i) => ray(i % 2 ? '#ffd23f' : '#ff7a59', 50, 50, a, 9, i % 2 ? 36 : 28, .13)) + c('#fff', 50, 50, 7) + around(8, a => c('#fff', ...at(50, 50, 38, a + .2), 1.6)),
  valentine: p('#d92c4b', 'M50 88C12 60 6 42 12 27c7-17 28-17 38 1 10-18 31-18 38-1 6 15 0 33-38 61Z') + l('#ff9db0', 'M22 32c3-7 9-9 14-8M26 48c4 8 11 15 19 22M74 44c-3 8-8 14-15 21', 4),
  easter: p('#f7c948', 'M50 8c20 0 32 30 32 48 0 21-14 36-32 36S18 77 18 56C18 38 30 8 50 8Z') + p('#2f9e8f', 'M19 48l8-7 8 7 8-7 7 7 8-7 8 7 8-7 7 7 1 10-8 7-8-7-8 7-8-7-7 7-8-7-8 7-8-7Z') + around(5, (a, i) => c('#e2486a', 28 + i * 11, 76, 3.4)) + around(4, (a, i) => c('#e2486a', 34 + i * 11, 26, 3)),
  passover: c('#7f5cc0', 50, 50, 42) + c('#efe4ff', 50, 50, 34) + around(6, (a, i) => c(['#c9553f', '#4c9a57', '#e0b050', '#fff', '#8b5a3c', '#7fbf6a'][i], ...at(50, 50, 22, a), 8)) + p('#7f5cc0', 'M50 38l4 8 8 1-6 6 2 9-8-5-8 5 2-9-6-6 8-1Z'),
  eid: c('#0f5a63', 50, 50, 42) + p('#ffd76a', 'M58 18a33 33 0 1 0 22 52 27 27 0 1 1-22-52Z') + p('#ffd76a', 'M70 30l3 8 9 0-7 6 3 9-8-6-8 6 3-9-7-6 9 0Z'),
  mother: l('#2b7a4c', 'M50 54V92M50 78c-12 0-18-7-20-14M50 82c12-1 18-8 20-15', 6) + p('#e8466b', 'M24 14l14 12L50 8l12 18 14-12c4 26-6 44-26 44S20 40 24 14Z') + l('#ffc2d0', 'M50 20v30M38 34c1 8 4 14 8 17M62 34c-1 8-4 14-8 17', 3),
  memorial: l('#2b6b3f', 'M50 52c2 14 0 26-6 40M46 78c8-1 14-5 17-11', 5) + around(5, a => c('#dc3a26', ...at(50, 36, 15, a - 1.57), 16)) + c('#2a1018', 50, 36, 10) + around(9, a => c('#f3d27a', ...at(50, 36, 14, a), 1.6)),
  juneteenth: c('#c22c22', 50, 50, 42) + p('#1b4fb5', 'M8 50a42 42 0 0 1 84 0Z') + around(12, a => ray('#fff', 50, 50, a, 20, 38, .13)) + p('#fff', 'M50 32l5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1Z'),
  father: p('#1b6fa8', 'M50 6l34 34-34 40L16 40Z') + p('#ffd23f', 'M50 6v74L16 40Z') + l('#123', 'M50 6v74M16 40h68', 2.5) + l('#c22c22', 'M50 80c10 4-8 8 2 14', 4) + p('#c22c22', 'M44 84l12-4-2 8ZM46 94l12-3-3 7Z'),
  fourth: p('#c22c22', 'M38 34C40 20 46 12 50 6c4 6 10 14 12 28v34H38Z') + p('#fff', 'M38 40h24v7H38ZM38 54h24v7H38Z') + p('#1b4fb5', 'M38 54L22 74h16ZM62 54l16 20H62Z') + c('#1b4fb5', 50, 28, 6) + ray('#ffb02e', 50, 68, 1.57, 9, 28, .9) + ray('#fff2a8', 50, 68, 1.57, 5, 17, .8),
  halloween: around(1, () => '') + [[-22, '#d9621c'], [22, '#d9621c'], [-11, '#ec7a24'], [11, '#ec7a24'], [0, '#ff9838']].map(([d, f]) => `<ellipse fill="${f}" cx="${50 + d}" cy="58" rx="17" ry="30"/>`).join('') + p('#3e6a2c', 'M45 32c0-10 2-16 9-20l5 4c-4 4-5 9-5 16Z') + p('#2a1420', 'M30 50l9-11 8 11ZM53 50l8-11 9 11ZM28 62c14 6 30 6 44 0-3 14-12 19-22 19s-19-5-22-19Z') + p('#ff9838', 'M42 65h7v6h-7ZM55 72h7v6h-7Z'),
  thanks: p('#b5622b', 'M6 56h88l-9 22c-1 4-4 6-8 6H23c-4 0-7-2-8-6Z') + p('#e8a050', 'M8 56C10 34 28 22 50 22s40 12 42 34Z') + l('#8c4317', 'M50 30v16M33 34l5 13M67 34l-5 13', 4) + around(9, (a, i) => c('#f3bd70', 12 + i * 9.5, 57, 5.4)) + l('#fff', 'M36 14c-4-4 4-6 0-11M50 13c-4-4 4-6 0-11M64 14c-4-4 4-6 0-11', 3),
  hanukkah: l('#1b4fb5', 'M50 32v52M30 84h40M38 38v8a12 12 0 0 0 24 0v-8M27 38v8a23 23 0 0 0 46 0v-8M16 38v8a34 34 0 0 0 68 0v-8', 5) + [16, 27, 38, 50, 62, 73, 84].map(x => p('#ff9a2e', `M${x} ${x === 50 ? 8 : 16}c6 8 5 14 0 16-5-2-6-8 0-16Z`)).join(''),
  diwali: p('#8a2f6b', 'M8 54h84c-4 22-20 34-42 34S12 76 8 54Z') + around(7, (a, i) => c('#ffd23f', 20 + i * 10, 66, 3)) + p('#ff8a1f', 'M50 6c18 22 16 40 0 48-16-8-18-26 0-48Z') + p('#ffe68a', 'M50 26c8 11 7 20 0 26-7-6-8-15 0-26Z'),
  christmas: p('#7a4522', 'M44 78h12v16H44Z') + p('#14603f', 'M50 10l20 26H60l16 22H63l17 24H20l17-24H24l16-22H30Z') + l('#8fd0a6', 'M41 34c6 3 12 3 18 0M34 56c10 5 22 5 32 0M30 76c13 5 27 5 40 0', 3) + [[42, 46], [60, 48], [50, 64], [36, 68], [66, 70]].map(([x, y], i) => c(['#ff6a4d', '#ffd23f', '#fff'][i % 3], x, y, 3.6)).join('') + p('#ffd23f', 'M50 2l3 7 8 0-6 5 2 8-7-5-7 5 2-8-6-5 8 0Z'),
  birthday: p('#f08bb0', 'M14 52h72v36H14Z') + p('#fff', 'M14 52h72v8c-6 0-6 8-12 8s-6-8-12-8-6 8-12 8-6-8-12-8-6 8-12 8-6-8-12-8Z') + p('#1b6fa8', 'M10 86h80v7H10Z') + [30, 50, 70].map((x, i) => p(['#1b4fb5', '#ffd23f', '#2b8a5a'][i], `M${x - 3} 30h6v22h-6Z`) + p('#ff9a2e', `M${x} 12c6 8 5 13 0 16-5-3-6-8 0-16Z`)).join(''),
  school: p('#1c7f86', 'M22 40c0-16 12-26 28-26s28 10 28 26v44c0 4-3 7-7 7H29c-4 0-7-3-7-7Z') + l('#0d4a50', 'M40 14c0-10 20-10 20 0', 5) + p('#ffc83d', 'M30 56h40v26H30Z') + l('#8a5a00', 'M30 64h40M50 64v7', 3) + p('#0d4a50', 'M32 36h36v7H32Z'),
  summer: around(14, (a, i) => ray(i % 2 ? '#ff8a2b' : '#ffc21f', 50, 50, a, 24, 46, .2)) + c('#ffd23f', 50, 50, 25) + l('#ff8a2b', 'M36 46c3-8 9-11 15-11M35 56c1 3 3 6 5 8', 4),
  winter: around(6, a => { const [x, y] = at(50, 50, 40, a), [m, n] = at(50, 50, 25, a), [q, r] = at(50, 50, 36, a + .34), [s, t] = at(50, 50, 36, a - .34); return l('#2a78b8', `M50 50L${x} ${y}M${m} ${n}L${q} ${r}M${m} ${n}L${s} ${t}`, 6); }) + c('#fff', 50, 50, 6),
  star: p('#ffb52e', 'M50 6l13 29 31 3-23 21 7 31-28-16-28 16 7-31L6 38l31-3Z') + l('#fff0b8', 'M50 24l7 16M34 46l-9 1M40 72l-5 4', 4),
  swap: p('#1b4fb5', 'M10 34h52V18l28 25-28 25V52H10Z') + p('#c22c22', 'M90 66H42V54L16 75l26 21V84h48Z'),
};
const bare = s => s.replace(/fill="[^"]*"/g, '').replace(/stroke="[^"]*"|stroke-width="[^"]*"/g, '');
export const sticker = (id, title = '') => `<svg class="sticker" viewBox="-9 -9 118 118" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}><g fill="#fff" stroke="#fff" stroke-width="15" stroke-linejoin="round" stroke-linecap="round">${bare(ART[id] ?? ART.star)}</g>${ART[id] ?? ART.star}</svg>`;

/** The sheet. `spans` are [label, from, to] in the words of the language. */
const day = (n, more = []) => [['The day itself, 9 am to 6 pm', `${n} 09:00`, `${n} 18:00`], ['The evening before to the evening after', `${n} - 1 day`, `${n} + 1 day`], ...more];
export const SHEET = [
  { id: 'newyear', name: 'New Year', on: "New Year's Day", spans: [["New Year's Eve to 2 January", "New Year's Day - 1 day", "New Year's Day + 1 day"], ["New Year's Eve, one night", "New Year's Day - 1 day", "New Year's Day"]] },
  { id: 'valentine', name: "Valentine's Day", on: "Valentine's Day", spans: day("Valentine's Day") },
  { id: 'easter', name: 'Easter', on: 'Easter', spans: [['Good Friday to Easter Monday', 'Easter - 2 days', 'Easter + 1 day'], ...day('Easter').slice(0, 1)] },
  { id: 'passover', name: 'Passover', on: 'Passover', spans: [['The first two nights', 'Passover - 1 day', 'Passover + 1 day'], ['The whole week', 'Passover - 1 day', 'Passover + 7 days']] },
  { id: 'eid', name: 'Eid al-Fitr', list: 'The date depends on the moon, so write in the dates your family uses.' },
  { id: 'mother', name: "Mother's Day", on: "Mother's Day", spans: day("Mother's Day"), fixed: 1 },
  { id: 'memorial', name: 'Memorial Day', on: 'Memorial Day', spans: [['The long weekend', 'Friday before Memorial Day', 'Memorial Day'], ...day('Memorial Day').slice(0, 1)] },
  { id: 'juneteenth', name: 'Juneteenth', on: 'Juneteenth', spans: day('Juneteenth') },
  { id: 'father', name: "Father's Day", on: "Father's Day", spans: day("Father's Day"), fixed: 1 },
  { id: 'fourth', name: 'Fourth of July', on: 'Independence Day', spans: [['9 am to 9 am the next day', 'Independence Day 09:00', 'Independence Day + 1 day 09:00'], ...day('Independence Day').slice(1)] },
  { id: 'summer', name: 'July', on: 'Jul 1', spans: [['1 to 31 July', 'Jul 1', 'Jul 31'], ['The first two weeks', 'Jul 1', 'Jul 15']], half: 1 },
  { id: 'school', name: 'School break', list: 'Copy the dates from the school website. Add a year at a time.' },
  { id: 'halloween', name: 'Halloween', on: 'Halloween', spans: [['3 pm to 8 am the next day', 'Halloween 15:00', 'Halloween + 1 day 08:00'], ['3 pm to 8 pm', 'Halloween 15:00', 'Halloween 20:00']] },
  { id: 'diwali', name: 'Diwali', list: 'The date follows a lunar calendar, so write in the dates your family uses.' },
  { id: 'thanks', name: 'Thanksgiving', on: 'Thanksgiving', spans: [['Wednesday to Friday', 'Wednesday before Thanksgiving', 'Friday after Thanksgiving'], ['Wednesday to Sunday', 'Wednesday before Thanksgiving', 'Sunday after Thanksgiving']] },
  { id: 'hanukkah', name: 'Hanukkah', on: 'Hanukkah', spans: [['The first two nights', 'Hanukkah - 1 day', 'Hanukkah + 1 day'], ['All eight days', 'Hanukkah - 1 day', 'Hanukkah + 7 days']], half: 1 },
  { id: 'christmas', name: 'Christmas', on: 'Christmas Day', spans: [['23 to 26 December', 'Dec 23', 'Dec 26'], ['24 to 26 December', 'Dec 24', 'Dec 26']], half: 1 },
  { id: 'winter', name: 'Winter break', on: 'Christmas Day', spans: [['20 December to 3 January', 'Dec 20', 'Jan 3']], half: 1 },
  { id: 'birthday', name: 'Birthday', born: 1 },
  { id: 'star', name: 'Your own day', own: 1 },
];
const WORDS = [[/new year/i, 'newyear'], [/valentine/i, 'valentine'], [/easter|good friday/i, 'easter'], [/passover|pesach/i, 'passover'], [/eid|ramadan/i, 'eid'], [/mother|mum|mom/i, 'mother'], [/memorial/i, 'memorial'], [/juneteenth/i, 'juneteenth'], [/father|dad/i, 'father'], [/fourth|independence/i, 'fourth'], [/birthday/i, 'birthday'], [/summer|july|june|august/i, 'summer'], [/school|spring break|term/i, 'school'], [/halloween/i, 'halloween'], [/diwali/i, 'diwali'], [/thanksgiving/i, 'thanks'], [/hanukkah|chanukah/i, 'hanukkah'], [/christmas|xmas|boxing/i, 'christmas'], [/winter/i, 'winter'], [/^swap/i, 'swap']];
export const artFor = name => WORDS.find(([r]) => r.test(name))?.[1] ?? 'star';
