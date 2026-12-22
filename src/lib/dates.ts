/**
 * Every date the site prints goes through here, so one day is written the same
 * way in a row, a byline, a feed item and a footer.
 *
 * Inputs are the `YYYY-MM-DD` strings the content holds. Nothing in this file
 * calls `new Date()` on the current clock, and nothing formats with `Intl` in a
 * component: the server and the browser have to render the same characters, and
 * a locale that differs between them is a hydration mismatch waiting to happen.
 */

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const RFC_MONTHS = MONTHS.map((month) => month.slice(0, 3));

type Parts = { year: number; month: number; day: number };

/** `YYYY-MM-DD` or `YYYY` — the two shapes the content and the registry use. */
function parts(iso: string): Parts | undefined {
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (day) {
    return { year: Number(day[1]), month: Number(day[2]), day: Number(day[3]) };
  }
  const year = /^(\d{4})$/.exec(iso);
  if (year) return { year: Number(year[1]), month: 1, day: 1 };
  return undefined;
}

/** "22 December 2026". A string that is not a date is returned untouched. */
export function formatDay(iso: string): string {
  const p = parts(iso);
  if (!p) return iso;
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}

/** "December 2026", for places where only the month is known or needed. */
export function formatMonth(iso: string): string {
  const p = parts(iso);
  if (!p) return iso;
  return `${MONTHS[p.month - 1]} ${p.year}`;
}

/**
 * "Tue, 22 Dec 2026 00:00:00 +0000", the date format RSS 2.0 requires.
 *
 * The content records days, not times, so every item publishes at midnight UTC
 * of its day. The time is a format requirement, not a statement that anything
 * happened at midnight.
 */
export function rfc822(iso: string): string {
  const p = parts(iso);
  if (!p) return iso;
  const weekday = WEEKDAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  const day = String(p.day).padStart(2, "0");
  return `${weekday}, ${day} ${RFC_MONTHS[p.month - 1]} ${p.year} 00:00:00 +0000`;
}

/** The newest of a set of `YYYY-MM-DD` strings, ignoring anything unparseable. */
export function newestDay(...days: Array<string | undefined>): string | undefined {
  let newest: string | undefined;
  for (const day of days) {
    if (!day || !parts(day)) continue;
    if (!newest || day > newest) newest = day;
  }
  return newest;
}
