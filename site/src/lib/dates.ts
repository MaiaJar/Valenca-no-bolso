/**
 * Date helpers. The project works with calendar dates (YYYY-MM-DD) in
 * Valença's timezone. Never use toISOString() for "today": it is UTC and
 * flips to the next day at 21:00 in Brasília.
 */
export const TIMEZONE = 'America/Sao_Paulo';

/** Today's date in Valença as YYYY-MM-DD. */
export function todayInValenca(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(now);
}
