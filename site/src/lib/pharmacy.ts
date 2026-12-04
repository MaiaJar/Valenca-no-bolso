/** Who is on duty on a given date (ADR 0024). Tested in tests/pharmacy.test.ts. */
import type { PharmacyDuty } from '../schemas/pharmacy-duty';

export interface Duty {
  date: string;
  kind: 'night' | 'sunday' | 'none' | 'outside';
  /** Weekday nights: open 21h to 8h. Sundays and holidays: open 24 hours. */
  night: string[];
  /** Sundays and holidays only: open 8h to 21h. */
  day: string[];
}

export function dutyOn(data: PharmacyDuty, date: string): Duty {
  if (date < data.period.from || date > data.period.to) return { date, kind: 'outside', night: [], day: [] };
  const special = data.sundaysAndHolidays.find((s) => s.date === date);
  if (special) return { date, kind: 'sunday', night: [special.night24], day: special.day };
  const night = data.night[date];
  return night ? { date, kind: 'night', night, day: [] } : { date, kind: 'none', night: [], day: [] };
}

/** "Ultrapopular (Rua Padre Luna)". */
export function pharmacyName(data: PharmacyDuty, id: string): string {
  const p = data.pharmacies.find((x) => x.id === id);
  if (!p) return id;
  return p.place ? `${p.name} (${p.place})` : p.name;
}

/** Dates of the roster from `from` on, for the list on the page. */
export function datesFrom(data: PharmacyDuty, from: string): string[] {
  const all = new Set([...Object.keys(data.night), ...data.sundaysAndHolidays.map((s) => s.date)]);
  return [...all].filter((d) => d >= from).sort();
}
