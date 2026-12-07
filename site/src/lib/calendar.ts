/**
 * Month calendar "Stardew Valley style": periods are bars that run across the
 * days they cover, single-day things are short bars, open-ended periods are
 * dashed. Pure functions, unit tested; the page only draws what this returns.
 */
import { addDays } from './agenda';

export type CalCategory = 'registration' | 'stage' | 'culture' | 'festival';

export interface CalItem {
  id: string;
  title: string;
  category: CalCategory;
  /** First and last day (inclusive). */
  start: string;
  end: string;
  /** Start or end not published: drawn dashed and clipped to the view. */
  openStart: boolean;
  openEnd: boolean;
  href: string;
  /** Extra line for the list, e.g. "20h · Grátis". */
  detail?: string;
}

export interface Segment {
  item: CalItem;
  /** 1-based grid columns (Sunday = 1), end exclusive. */
  colStart: number;
  colEnd: number;
  lane: number;
  continuesLeft: boolean;
  continuesRight: boolean;
}

export interface Week {
  days: { iso: string; inMonth: boolean; isToday: boolean }[];
  segments: Segment[];
  lanes: number;
}

const FAR_PAST = '0000-01-01';
const FAR_FUTURE = '9999-12-31';

export function openPeriod(start: string | null, end: string | null) {
  return { start: start ?? FAR_PAST, end: end ?? FAR_FUTURE, openStart: start === null, openEnd: end === null };
}

function weekday(iso: string): number {
  return new Date(`${iso}T12:00:00Z`).getUTCDay();
}

export function monthWeeks(year: number, month: number, items: CalItem[], today: string): Week[] {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const nextMonth = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const last = addDays(nextMonth, -1);
  let cursor = addDays(first, -weekday(first));
  const weeks: Week[] = [];
  while (cursor <= last) {
    const days = Array.from({ length: 7 }, (_, i) => {
      const iso = addDays(cursor, i);
      return { iso, inMonth: iso >= first && iso <= last, isToday: iso === today };
    });
    const weekStart = days[0].iso;
    const weekEnd = days[6].iso;
    const visible = items
      .filter((it) => it.start <= weekEnd && it.end >= weekStart)
      .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : b.end.localeCompare(a.end)));
    const laneEnds: string[] = [];
    const segments: Segment[] = visible.map((item) => {
      const s = item.start < weekStart ? weekStart : item.start;
      const e = item.end > weekEnd ? weekEnd : item.end;
      let lane = laneEnds.findIndex((end) => end < s);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = e;
      return {
        item,
        colStart: weekday(s) + 1,
        colEnd: weekday(e) + 2,
        lane,
        continuesLeft: item.start < weekStart,
        continuesRight: item.end > weekEnd,
      };
    });
    weeks.push({ days, segments, lanes: laneEnds.length });
    cursor = addDays(cursor, 7);
  }
  return weeks;
}

/** Items that touch a month, for the list under the grid. */
export function itemsInMonth(items: CalItem[], year: number, month: number): CalItem[] {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const last = addDays(month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`, -1);
  return items
    .filter((it) => it.start <= last && it.end >= first)
    .sort((a, b) => (a.openStart ? first : a.start).localeCompare(b.openStart ? first : b.start));
}

export function nextMonths(today: string, count: number): { year: number; month: number }[] {
  let year = Number(today.slice(0, 4));
  let month = Number(today.slice(5, 7));
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({ year, month });
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return out;
}

export const categoryInfo: Record<CalCategory, { label: string; icon: 'doc' | 'flag' | 'music' | 'star' }> = {
  registration: { label: 'Inscrições abertas', icon: 'doc' },
  stage: { label: 'Etapas de seleção', icon: 'flag' },
  culture: { label: 'Cultura', icon: 'music' },
  festival: { label: 'Festas da cidade', icon: 'star' },
};

const SHORT_WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
/** "qui, 24/12". */
export function shortDay(iso: string): string {
  return `${SHORT_WEEKDAYS[weekday(iso)]}, ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** Start and end as the pop-up shows them; open ends say so instead of a date. */
export function periodLines(it: CalItem): string[] {
  if (!it.openStart && !it.openEnd && it.start === it.end) return [`Dia ${shortDay(it.start)}`];
  return [
    it.openStart ? 'Começo: sem data divulgada' : `Começa ${shortDay(it.start)}`,
    it.openEnd ? 'Fim: sem data divulgada' : `Termina ${shortDay(it.end)}`,
  ];
}

/** Items that cover a day, in the order of the month list. */
export function itemsOnDay(items: CalItem[], iso: string): CalItem[] {
  return items.filter((it) => it.start <= iso && it.end >= iso).sort((a, b) => a.start.localeCompare(b.start));
}
