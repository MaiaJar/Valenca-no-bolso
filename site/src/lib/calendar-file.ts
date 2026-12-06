/**
 * "Pôr na agenda" (ADR 0044): an iCalendar file (.ics) for any calendar app
 * and a link that opens Google Agenda with the event filled in. Nothing is
 * sent anywhere until the person taps; the file is built with the site.
 * Pure functions, tested in tests/calendar-file.test.ts.
 */

export interface CalendarItem {
  /** Stable id, unique on the site: "agenda-a-magica-do-riso-20261212-1600". */
  uid: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM in Valença; without it the item is a whole day. */
  time?: string;
  /** Last day (inclusive) of an all-day item that lasts more than one day. */
  endDate?: string;
  location?: string;
  description?: string;
  /** When the data was last checked (YYYY-MM-DD), used as the file's timestamp. */
  stamp: string;
  /** Reminder before the start, as an RFC 5545 duration; defaults to 2 hours (timed) or 9h the day before (all day). */
  alarm?: string;
}

const compact = (date: string) => date.replaceAll('-', '');

function nextDay(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Valença's time to UTC. Brazil has had no daylight saving time since 2019,
 * so the offset is a fixed three hours.
 */
export function valencaToUtc(date: string, time: string): string {
  const d = new Date(`${date}T${time}:00-03:00`);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** Escapes text values (RFC 5545, 3.3.11). */
export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Folds lines longer than 75 octets, without splitting a UTF-8 character. */
export function fold(line: string): string {
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = new TextEncoder().encode(ch).length;
    const limit = out.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      out.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n ');
}

/** One .ics file with the given items. Timed items get a reminder 2 hours before; all-day items at 9h the day before. */
export function icsFile(items: CalendarItem[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Valenca no Bolso//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const item of items) {
    lines.push('BEGIN:VEVENT', `UID:${item.uid}@valenca-no-bolso`, `DTSTAMP:${compact(item.stamp)}T120000Z`);
    if (item.time) {
      lines.push(`DTSTART:${valencaToUtc(item.date, item.time)}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compact(item.date)}`, `DTEND;VALUE=DATE:${compact(nextDay(item.endDate ?? item.date))}`);
    }
    lines.push(`SUMMARY:${escapeText(item.title)}`);
    if (item.location) lines.push(`LOCATION:${escapeText(item.location)}`);
    if (item.description) lines.push(`DESCRIPTION:${escapeText(item.description)}`);
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(item.title)}`,
      `TRIGGER:${item.alarm ?? (item.time ? '-PT2H' : '-PT15H')}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Google Agenda with the item filled in; the person still has to save it. */
export function googleCalendarUrl(item: CalendarItem): string {
  const dates = item.time
    ? `${compact(item.date)}T${item.time.replace(':', '')}00/${compact(item.date)}T${item.time.replace(':', '')}00`
    : `${compact(item.date)}/${compact(nextDay(item.endDate ?? item.date))}`;
  const params = new URLSearchParams({ action: 'TEMPLATE', text: item.title, dates });
  if (item.time) params.set('ctz', 'America/Sao_Paulo');
  if (item.description) params.set('details', item.description);
  if (item.location) params.set('location', item.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** File name for one item: "a-magica-do-riso-20261212-1600.ics". */
export function itemFile(slug: string, date: string, time?: string): string {
  return `${slug}-${compact(date)}${time ? `-${time.replace(':', '')}` : ''}.ics`;
}

interface EventLike {
  slug: string;
  title: string;
  summary: string;
  venue: { name: string; address?: string };
  source: { url: string };
  verifiedAt: string;
}

/** One session of an agenda event. */
export function sessionItem(event: EventLike, session: { date: string; time: string }): CalendarItem {
  return {
    uid: `agenda-${event.slug}-${session.date.replaceAll('-', '')}-${session.time.replace(':', '')}`,
    title: event.title,
    date: session.date,
    time: session.time,
    location: [event.venue.name, event.venue.address, 'Valença - RJ'].filter(Boolean).join(', '),
    description: `${event.summary}\nConfira antes de sair: ${event.source.url}`,
    stamp: event.verifiedAt,
  };
}

interface OpportunityLike {
  slug: string;
  title: string;
  verifiedAt: string;
}
interface StepLike {
  title: string;
  start: string | null;
  end?: string;
  description?: string;
}

/** One dated step of an opportunity's timeline; null for steps without a date. */
export function stepItem(o: OpportunityLike, step: StepLike, index: number, pageUrl: string): CalendarItem | null {
  if (!step.start) return null;
  return {
    uid: `oportunidade-${o.slug}-etapa-${index + 1}-${step.start.replaceAll('-', '')}`,
    title: `${o.title}: ${step.title}`,
    date: step.start,
    endDate: step.end && step.end !== step.start ? step.end : undefined,
    description: [step.description, `Datas podem mudar por comunicado. Detalhes: ${pageUrl}`].filter(Boolean).join('\n'),
    stamp: o.verifiedAt,
  };
}

interface TenderLike {
  id: string;
  buyer: string;
  object: string;
  closes: string;
  pncpUrl: string;
}

/** File name of a purchase's deadline: "29076130000190-1-000388-2026". */
export const tenderFile = (id: string) => id.replace(/[^0-9A-Za-z]+/g, '-').replace(/^-|-$/g, '');

/** The proposal deadline of an open purchase (ADR 0051), with a reminder the day before. */
export function tenderItem(t: TenderLike, checkedOn: string): CalendarItem {
  const short = t.object.length > 80 ? `${t.object.slice(0, 77).replace(/\s+\S*$/, '')}...` : t.object;
  return {
    uid: `licitacao-${tenderFile(t.id)}`,
    title: `Prazo de proposta: ${short} (${t.buyer})`,
    date: t.closes.slice(0, 10),
    time: t.closes.slice(11, 16),
    description: `${t.object}\nO prazo pode mudar e a compra pode ser suspensa. Edital: ${t.pncpUrl}`,
    stamp: checkedOn,
    alarm: '-P1D',
  };
}
