/**
 * "Próximos ônibus" (ADR 0037): the departures from one place in the next
 * hours. Pure functions, unit tested; the page runs the same logic in the
 * browser with the data it embeds.
 */
import { inTwentyFourHours } from './bus';
export interface Trip {
  /** Line number, or "municipal". */
  number: string;
  /** Where the bus goes from `from`. */
  to: string;
  from: string;
  /** 8 flags: Monday to Sunday, then holidays. */
  days: string;
  /** 24h times, in order. */
  times: string[];
  /** Anchor of the line on the page. */
  anchor: string;
  /** Timetable not confirmed by an official source yet. */
  pending?: boolean;
}

export interface NextDeparture {
  time: string;
  number: string;
  to: string;
  anchor: string;
  pending?: boolean;
  /** Minutes from now (only for today). */
  inMinutes?: number;
}

/** The other end of a line named "A - B" or "A x B", seen from `from`. */
export function destination(name: string, from: string): string {
  const parts = name.split(/\s+(?:-|x|X|–)\s+/).map((p) => p.trim());
  if (parts.length === 2) {
    const fold = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    if (fold(parts[0]) === fold(from)) return parts[1];
    if (fold(parts[1]) === fold(from)) return parts[0];
  }
  return name;
}

/** 0 = Monday ... 6 = Sunday, for an ISO date. */
export function weekdayIndex(iso: string): number {
  return (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7;
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/**
 * Departures from `from` on `date` at or after `time`, soonest first. On a
 * holiday (ADR 0046) the holiday flag of each timetable is used instead of the weekday.
 */
export function nextDepartures(
  trips: Trip[],
  from: string,
  date: string,
  time: string,
  limit = 6,
  holidays: ReadonlySet<string> = new Set(),
): NextDeparture[] {
  const day = holidays.has(date) ? 7 : weekdayIndex(date);
  const now = minutes(time);
  return trips
    .filter((t) => t.from === from && t.days[day] === '1')
    .flatMap((t) =>
      t.times
        .filter((x) => minutes(x) >= now)
        .map((x) => ({ time: x, number: t.number, to: t.to, anchor: t.anchor, pending: t.pending, inMinutes: minutes(x) - now })),
    )
    .sort((a, b) => a.time.localeCompare(b.time) || a.to.localeCompare(b.to, 'pt-BR'))
    .slice(0, limit);
}

interface LineData {
  id: string;
  number: string | null;
  name: string;
  departures: { from: string; days: string; times: string[] }[];
}
interface MunicipalData {
  slug: string;
  name: string;
  departures: { from: string; days: string; times: string[] }[];
  officialCheck?: { status: string } | null;
}

/** Every departure of every line, intercity (DETRO) and municipal. */
export function buildTrips(lines: LineData[], municipal: MunicipalData[]): Trip[] {
  return [
    ...lines.flatMap((line) =>
      line.departures.map((d) => ({
        number: line.number ?? 'sem nº',
        to: destination(line.name, d.from),
        from: d.from,
        days: d.days,
        times: inTwentyFourHours(d.times).map((t) => t.time).sort(),
        anchor: `linha-${line.id}`,
      })),
    ),
    ...municipal.flatMap((line) =>
      line.departures.map((d) => ({
        number: 'municipal',
        to: destination(line.name, d.from),
        from: d.from,
        days: d.days,
        times: [...d.times].sort(),
        anchor: `linha-${line.slug}`,
        pending: line.officialCheck?.status === 'pending',
      })),
    ),
  ];
}

const foldName = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/**
 * The departure point named like a place (ADR 0042): Conservatória, Barão de
 * Juparanã... Only where buses start, since the timetables list no stops.
 */
export function departurePoint(trips: Trip[], place: string): string | null {
  return trips.find((t) => foldName(t.from) === foldName(place))?.from ?? null;
}
