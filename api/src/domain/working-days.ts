/**
 * Working-day maths on plain "YYYY-MM-DD" strings.
 *
 * Dates are calendar dates, not moments in time, so everything runs in UTC and
 * a server in any time zone gets the same answer. The strings also sort and
 * compare correctly with < and >.
 */
function shiftDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday to Friday. Public holidays are ignored, as the brief asks. */
export function isWorkingDay(date: string): boolean {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return day !== 0 && day !== 6;
}

/** Day 1 is the first working day AFTER `start`, even if `start` is a weekend. */
export function addWorkingDays(start: string, days: number): string {
  let date = start;
  let remaining = days;
  while (remaining > 0) {
    date = shiftDays(date, 1);
    if (isWorkingDay(date)) remaining--;
  }
  return date;
}

/** Working days after `from`, up to and including `to`. 0 if `to` is not later. */
export function workingDaysBetween(from: string, to: string): number {
  let count = 0;
  for (let d = from; d < to; ) {
    d = shiftDays(d, 1);
    if (isWorkingDay(d)) count++;
  }
  return count;
}
