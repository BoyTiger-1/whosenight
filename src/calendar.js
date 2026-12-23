// Calendar arithmetic. A moment is a whole number of minutes on the local wall
// clock, counted from 1970-01-01 00:00. There are no time zones here: a
// handover "at 18:00" means 18:00 on the kitchen clock, summer or winter.

export const DAY = 1440, WEEK = 7 * DAY;
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const SHORT_MONTHS = MONTHS.map(m => m.slice(0, 3));

export const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysIn = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
export const mod = (a, n) => ((a % n) + n) % n;

/** Day number of a civil date (Howard Hinnant's days_from_civil). */
export function dayOf(y, m, d) {
  if (m <= 2) y--;
  const era = Math.floor(y / 400), yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
}

export function civil(day) {
  const z = day + 719468, era = Math.floor(z / 146097), doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153);
  const m = mp < 10 ? mp + 3 : mp - 9;
  return { y: yoe + era * 400 + (m <= 2 ? 1 : 0), m, d: doy - Math.floor((153 * mp + 2) / 5) + 1 };
}

/** 0 = Monday ... 6 = Sunday */
export const weekday = day => mod(day + 3, 7);
export const nthWeekday = (y, m, wd, n) => {
  if (n === -1) { const last = dayOf(y, m, daysIn(y, m)); return last - mod(weekday(last) - wd, 7); }
  const first = dayOf(y, m, 1), day = first + mod(wd - weekday(first), 7) + 7 * (n - 1);
  return civil(day).m === m ? day : null;
};

/** Western Easter, the anonymous Gregorian algorithm. */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return dayOf(y, Math.floor(n / 31), (n % 31) + 1);
}

/** Orthodox Easter: the Julian date moved to the Gregorian calendar. */
export function orthodoxEaster(y) {
  const d = (19 * (y % 19) + 15) % 30, e = (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7, n = d + e + 114;
  const shift = Math.floor(y / 100) - Math.floor(y / 400) - 2;
  return dayOf(y, Math.floor(n / 31), (n % 31) + 1) + shift;
}

/** 1 Tishri of a Hebrew year, by the fixed arithmetic calendar. */
function hebrewNewYear(h) {
  const delay = y => {
    const months = Math.floor((235 * y - 234) / 19), parts = 12084 + 13753 * months;
    const day = 29 * months + Math.floor(parts / 25920);
    return mod(3 * (day + 1), 7) < 3 ? day + 1 : day;
  };
  const a = delay(h - 1), b = delay(h), c = delay(h + 1);
  const fix = c - b === 356 ? 2 : b - a === 382 ? 1 : 0;
  return b + fix - 2092591 + 1;
}
export const roshHashanah = y => hebrewNewYear(y + 3761);
export const passover = y => hebrewNewYear(y + 3761) - 163;
export const hanukkah = y => {            // 25 Kislev. Heshvan has 30 days only in a 355 or 385 day year.
  const h = y + 3761, start = hebrewNewYear(h), len = hebrewNewYear(h + 1) - start;
  return start + 30 + (len % 10 === 5 ? 30 : 29) + 24;
};

const fixed = (m, d) => y => dayOf(y, m, d), nth = (m, wd, n) => y => nthWeekday(y, m, wd, n);
/** Named days the language knows. Plans can add their own, or replace one, with `day`. */
export const HOLIDAYS = {
  "New Year's Day": fixed(1, 1), 'Martin Luther King Day': nth(1, 0, 3), "Presidents' Day": nth(2, 0, 3),
  "Valentine's Day": fixed(2, 14), 'Good Friday': y => easter(y) - 2, Easter: easter, 'Easter Monday': y => easter(y) + 1,
  'Orthodox Easter': orthodoxEaster, Passover: passover, "Mother's Day": nth(5, 6, 2), 'Memorial Day': nth(5, 0, -1),
  Juneteenth: fixed(6, 19), "Father's Day": nth(6, 6, 3), 'Independence Day': fixed(7, 4), 'Labor Day': nth(9, 0, 1),
  'Rosh Hashanah': roshHashanah, 'Yom Kippur': y => roshHashanah(y) + 9, 'Columbus Day': nth(10, 0, 2),
  "Indigenous Peoples' Day": nth(10, 0, 2), Halloween: fixed(10, 31), 'Veterans Day': fixed(11, 11), Thanksgiving: nth(11, 3, 4),
  Hanukkah: hanukkah, 'Christmas Eve': fixed(12, 24), 'Christmas Day': fixed(12, 25), 'Boxing Day': fixed(12, 26), "New Year's Eve": fixed(12, 31),
};
/** Days we refuse to guess, because the date is set by sighting or by a local calendar. */
export const LISTED_DAYS = ['Eid al-Fitr', 'Eid al-Adha', 'Ramadan', 'Diwali', 'Lunar New Year', 'Chinese New Year', 'Holi', 'Vesak', 'Nowruz'];

const p2 = n => String(n).padStart(2, '0');
export const isoDate = day => { const c = civil(day); return `${String(c.y).padStart(4, '0')}-${p2(c.m)}-${p2(c.d)}`; };
export const clock = t => { const m = mod(t, DAY); return `${p2(Math.floor(m / 60))}:${p2(m % 60)}`; };
export const isoMoment = t => `${isoDate(Math.floor(t / DAY))}T${clock(t)}`;
export const longDate = day => { const c = civil(day); return `${WEEKDAYS[weekday(day)].slice(0, 3)} ${c.d} ${SHORT_MONTHS[c.m - 1]} ${c.y}`; };
export const longMoment = t => `${longDate(Math.floor(t / DAY))}, ${clock(t)}`;
export function parseIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?$/.exec(s);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(x => (x === undefined ? undefined : +x));
  if (mo < 1 || mo > 12 || d < 1 || d > daysIn(y, mo) || h > 23 || mi > 59) return null;
  return { day: dayOf(y, mo, d), min: h === undefined ? null : h * 60 + mi };
}
/** ISO week number of a day, used only to explain why "even weeks" go wrong. */
export function isoWeek(day) {
  const thu = day - weekday(day) + 3, y = civil(thu).y;
  return { year: y, week: Math.floor((thu - dayOf(y, 1, 1)) / 7) + 1 };
}
