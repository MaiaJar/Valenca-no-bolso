/**
 * Data contracts for the cultural agenda.
 *  - EventSchema (data/events/<slug>.json): something with dates, e.g. a play
 *    at Teatro Sesc Rosinha de Valença, copied from the organiser's official page.
 *  - AnnualEventSchema (data/events-annual/<slug>.json): city festivals that come
 *    back every year. Dates are only shown for an edition a source confirmed.
 * Summaries are written by us, short, never copied from the source.
 */
import { z } from 'zod';
import { todayInValenca } from '../lib/dates';

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const httpsUrl = z.url({ protocol: /^https$/ });
const isoDate = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const EventSourceSchema = z.object({
  publisher: text,
  url: httpsUrl,
  /** official = the organiser or a public body; news = press coverage. */
  kind: z.enum(['official', 'news']),
});

export const VenueSchema = z.object({ name: text, address: text.optional() });

export const EventSchema = z
  .object({
    schemaVersion: z.literal(1),
    slug,
    title: text,
    /** Category as the source names it (Música, Teatro, Audiovisual...). */
    category: text,
    summary: text.max(160),
    venue: VenueSchema,
    sessions: z.array(z.object({ date: isoDate, time })).min(1),
    free: z.boolean(),
    price: text.optional(),
    ageRating: text.optional(),
    accessibility: z.array(text).default([]),
    source: EventSourceSchema,
    verifiedAt: isoDate,
  })
  .superRefine((e, ctx) => {
    if (!e.free && !e.price) ctx.addIssue({ code: 'custom', path: ['price'], message: 'paid events need a price' });
    if (e.verifiedAt > todayInValenca()) ctx.addIssue({ code: 'custom', path: ['verifiedAt'], message: 'verifiedAt is in the future' });
    const sorted = [...e.sessions].map((s) => s.date + s.time);
    if (sorted.join() !== [...sorted].sort().join()) ctx.addIssue({ code: 'custom', path: ['sessions'], message: 'sessions must be in order' });
  });

export const AnnualEventSchema = z.object({
  schemaVersion: z.literal(1),
  slug,
  title: text,
  summary: text.max(200),
  /** When it usually happens, in words ("junho", "agosto, com o dia 15 como data principal"). */
  usually: text,
  place: text,
  organizer: text.optional(),
  lastEdition: z
    .object({
      label: text,
      start: isoDate,
      end: isoDate.optional(),
      endNote: text.optional(),
      source: EventSourceSchema,
    })
    .optional(),
  /** Filled only when a source confirms the next edition. */
  nextEdition: z
    .object({ label: text, start: isoDate, end: isoDate.optional(), source: EventSourceSchema })
    .optional(),
  verifiedAt: isoDate,
});

export type CultureEvent = z.infer<typeof EventSchema>;
export type AnnualEvent = z.infer<typeof AnnualEventSchema>;
