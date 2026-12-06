/**
 * Holiday dates for a year (ADR 0046). Pure, tested in tests/holidays.test.ts.
 */
import type { Holidays } from '../schemas/holidays';

/** Easter Sunday (Gregorian), Anonymous algorithm (Meeus/Jones/Butcher). */
export function easter(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export interface HolidayDate {
  date: string;
  name: string;
  kind: 'nacional' | 'estadual' | 'municipal';
  sourceId: string;
}

/** Every holiday of the year, in date order. */
export function holidaysOf(data: Holidays, year: number): HolidayDate[] {
  return data.holidays
    .map((h) => ({
      date: 'fixed' in h.rule ? `${year}-${h.rule.fixed}` : addDays(easter(year), h.rule.easter),
      name: h.name,
      kind: h.kind,
      sourceId: h.sourceId,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** The holiday on a date, if any. */
export function holidayOn(data: Holidays, date: string): HolidayDate | undefined {
  return holidaysOf(data, Number(date.slice(0, 4))).find((h) => h.date === date);
}
