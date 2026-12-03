/**
 * Data contract for an intermunicipal bus line (data/bus/<detro id>.json).
 * Copied from the DETRO-RJ public line page (horários pré-definidos and
 * tarifas). Times are kept exactly as the source lists them, in its order:
 * the source sometimes writes afternoon times without the 24h format, and the
 * site points that out instead of guessing (lib/bus.ts).
 */
import { z } from 'zod';
import { todayInValenca } from '../lib/dates';

export const busAreas = ['valenca', 'conservatoria', 'barao-de-juparana', 'santa-isabel-do-rio-preto'] as const;

const text = z.string().trim().min(1);

export const BusLineSchema = z
  .object({
    schemaVersion: z.literal(1),
    /** DETRO-RJ line id, the `linha` parameter of its page. */
    id: z.string().regex(/^\d{9}$/),
    /** Line number (P115). null for lines the DETRO lists as "SEM Nº". */
    number: text.nullable(),
    name: text,
    via: text.nullable(),
    operator: text,
    operatorLegalName: text,
    service: text,
    /** Where the line serves Valença: the city itself or one of its districts. */
    area: z.enum(busAreas),
    fares: z.array(
      z.object({ kind: z.enum(['line', 'section']), stretch: text, price: z.number().positive() }),
    ),
    departures: z
      .array(
        z.object({
          from: text,
          /** 8 flags: seg ter qua qui sex sáb dom feriado. */
          days: z.string().regex(/^[01]{8}$/).refine((d) => d.includes('1'), 'at least one day'),
          times: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1),
        }),
      )
      .min(1),
    source: z.object({ publisher: z.literal('DETRO-RJ'), url: z.url({ protocol: /^https$/ }) }),
    /**
     * Differences found between the DETRO page and what is actually on sale
     * (checked by hand on a ticket site). Shown as a warning; the DETRO data
     * above is never replaced by them.
     */
    saleCheck: z
      .object({
        checkedAt: z.iso.date(),
        /** Day the tickets were for (a single day shown on the ticket site). */
        forDate: z.iso.date(),
        where: text,
        url: z.url({ protocol: /^https$/ }),
        departures: z.array(z.object({ from: text, to: text, times: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1) })).min(1),
      })
      .optional(),
    verifiedAt: z.iso.date(),
  })
  .superRefine((l, ctx) => {
    if (!l.source.url.endsWith(`linha=${l.id}`)) {
      ctx.addIssue({ code: 'custom', path: ['source', 'url'], message: 'source url must point to this line id' });
    }
    if (l.verifiedAt > todayInValenca()) {
      ctx.addIssue({ code: 'custom', path: ['verifiedAt'], message: 'verifiedAt is in the future' });
    }
  });

export type BusLine = z.infer<typeof BusLineSchema>;
