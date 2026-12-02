/**
 * Derived views across opportunities: what a card should say right now,
 * and the next dates in the city (the seed of the future calendar).
 */
import type { Opportunity } from '../schemas/opportunity';
import { effectiveStatus, type Status } from './status';
import { timelineStates } from './timeline';
import { formatPeriod } from './format';

export type Digest = { status: Status; headline: string };

/** One line that answers "what matters about this today". */
export function digest(o: Opportunity, today: string): Digest {
  const status = effectiveStatus(o, today);
  const states = timelineStates(o.timeline, today);
  const i = states.findIndex((s) => s === 'now' || s === 'next');
  if (i >= 0) {
    const step = o.timeline[i];
    const when = formatPeriod(step.start!, step.end);
    return { status, headline: states[i] === 'now' ? `Agora: ${step.title} (${when})` : `Próxima etapa ${when}: ${step.title}` };
  }
  const r = o.registration;
  if (status === 'open') {
    const note = r.closesNote?.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase());
    return { status, headline: r.closesAt ? `Inscrições até ${formatPeriod(r.closesAt)}` : `Prazo: ${note ?? 'não informado'}` };
  }
  if (status === 'upcoming' && r.opensAt) return { status, headline: `Inscrições a partir de ${formatPeriod(r.opensAt)}` };
  return { status, headline: 'Inscrições encerradas' };
}

export type UpcomingDate = { start: string; end?: string; title: string; slug: string; opportunity: string };

/** Next dated steps across all opportunities (now or future), soonest first. */
export function upcomingDates(list: Opportunity[], today: string, limit = 6): UpcomingDate[] {
  const out: UpcomingDate[] = [];
  for (const o of list) {
    const states = timelineStates(o.timeline, today);
    o.timeline.forEach((t, i) => {
      if (t.start && (states[i] === 'now' || states[i] === 'next' || states[i] === 'upcoming')) {
        out.push({ start: t.start, end: t.end, title: t.title, slug: o.slug, opportunity: o.title });
      }
    });
    const c = o.registration.closesAt;
    if (c && c >= today && o.status !== 'closed') {
      out.push({ start: c, title: 'Último dia de inscrição', slug: o.slug, opportunity: o.title });
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start)).slice(0, limit);
}
