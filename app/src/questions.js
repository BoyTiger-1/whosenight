import { parseIso, civil, weekday, isoDate, quote } from '../../src/index.js';

/** Turn the answers into a plan. No page code here, so the tests can run it. */
export function write(a) {
  const A = quote(a.a), B = quote(a.b), kid = quote(a.child), first = parseIso(a.start).day, y = civil(first).y, out = [`plan "${a.child.replace(/["#]/g, '')}'s two homes"`, '', `homes ${A}, ${B}`, `child ${kid} born ${a.born}`, `from ${a.start} until ${kid} is 18`, `exchange at ${a.time}`], base = [], hol = [];
  const other = h => (h === 'a' ? B : A), me = h => (h === 'a' ? A : B), turn = (h, year) => (year % 2 ? `with ${other(h)} in even years, ${me(h)} in odd years` : `with ${me(h)} in even years, ${other(h)} in odd years`), rule = (list, name, ...l) => { list.push(name); out.push('', `rule ${name}`, ...l.map(x => `  ${x}`)); };
  if (a.pattern === 'weekends' || a.pattern === 'monthly') { out.push(`usually ${A}`); const fri = first + ((4 - weekday(first) + 7) % 7); rule(base, 'Weekends', `with ${B}`, ...(a.pattern === 'weekends' ? ['every 2 weeks from Friday to Sunday', `counting from ${isoDate(fri)}`] : ['every month from 1st, 3rd, 5th Friday to Sunday'])); if (a.dinner) rule(base, 'Wednesday dinner', `with ${B}`, 'every week from Wednesday 16:00 to Wednesday 19:30'); } else rule(base, 'Nights', { week: `rotate ${A} 7, ${B} 7`, 223: `rotate ${A} 2, ${B} 2, ${A} 3, ${B} 2, ${A} 2, ${B} 3`, 2255: `rotate ${A} 2, ${B} 2, ${A} 5, ${B} 5` }[a.pattern], `counting from ${a.start}`);
  if (a.thanks) rule(hol, 'Thanksgiving', turn(a.thanks, y), 'every year from Wednesday before Thanksgiving to Friday after Thanksgiving');
  if (a.xmas) rule(hol, 'Christmas', turn(a.xmas, y), 'every year from Dec 23 to Dec 26');
  if (a.ny) rule(hol, 'New Year', turn(a.ny, y + 1), "every year from New Year's Day - 1 day to New Year's Day + 1 day");
  if (a.july) rule(hol, 'July', ...(y % 2 ? [`with ${other(a.july)} then ${me(a.july)} in even years, ${me(a.july)} then ${other(a.july)} in odd years`] : [`with ${me(a.july)} then ${other(a.july)} in even years, ${other(a.july)} then ${me(a.july)} in odd years`]), 'every year from Jul 1 to Jul 31');
  if (a.mum) rule(hol, "Mother's Day", `with ${me(a.mum)}`, "every year from Mother's Day 09:00 to Mother's Day"); if (a.dad) rule(hol, "Father's Day", `with ${me(a.dad)}`, "every year from Father's Day 09:00 to Father's Day");
  if (hol.length) out.push('', ...(hol.length > 1 ? [`group Holidays is ${hol.join(', ')}`, `Holidays beat ${base.join(', ')}`] : [`${hol[0]} beats ${base.join(', ')}`])); if (a.xmas) out.push('', 'expect Christmas Day alternates'); return `${out.join('\n')}\n`;
}
