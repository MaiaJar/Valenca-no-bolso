/** Splits event sessions into "this week" and "later", in date order. Pure, unit tested. */
export interface Session<E> { event: E; date: string; time: string }

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function splitSessions<E extends { sessions: { date: string; time: string }[] }>(events: E[], today: string) {
  const all: Session<E>[] = events
    .flatMap((event) => event.sessions.map((s) => ({ event, ...s })))
    .filter((s) => s.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const weekEnd = addDays(today, 6);
  return { week: all.filter((s) => s.date <= weekEnd), later: all.filter((s) => s.date > weekEnd) };
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function dayParts(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  return { day: iso.slice(8, 10), month: MONTHS[d.getUTCMonth()], weekday: WEEKDAYS[d.getUTCDay()] };
}

export function timeLabel(time: string): string {
  const [h, m] = time.split(':');
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`;
}
