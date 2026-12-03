/**
 * Data contract for a municipal bus line, district <-> Valença centre
 * (data/bus-municipal/<slug>.json). See ADR 0015.
 *
 * The Prefeitura does not publish these timetables online, so the source is
 * the timetable posted at the Rodoviária de Valença, recorded with a photo,
 * the date it was seen and the start date printed on it. The line shows a
 * pending check until the Prefeitura answers the access-to-information request.
 */
import { z } from 'zod';
import { todayInValenca } from '../lib/dates';

const text = z.string().trim().min(1);
const isoDate = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const MunicipalBusLineSchema = z
  .object({
    schemaVersion: z.literal(1),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    name: text,
    /** District served, in plain words (Parapeúna, Conservatória...). */
    district: text,
    /** Company, when the source names it. */
    operator: text.nullable(),
    departures: z
      .array(
        z.object({
          from: text,
          /** 8 flags: seg ter qua qui sex sáb dom feriado. */
          days: z.string().regex(/^[01]{8}$/).refine((d) => d.includes('1'), 'at least one day'),
          times: z.array(time).min(1),
        }),
      )
      .min(1),
    source: z.object({
      kind: z.literal('posted-timetable'),
      /** Where the timetable is posted. */
      where: text,
      /** Start date printed on the timetable. */
      validFrom: isoDate.nullable(),
      /** Day the photo was received and transcribed. */
      seenAt: isoDate,
      /** File name in site/src/assets/bus. */
      photo: z.string().regex(/^[a-z0-9-]+\.(jpg|png|webp)$/),
    }),
    /** Request to the Prefeitura to confirm the timetable (LAI). */
    officialCheck: z
      .object({ requestedAt: isoDate, status: z.enum(['pending', 'confirmed', 'different']) })
      .optional(),
    verifiedAt: isoDate,
  })
  .superRefine((l, ctx) => {
    if (l.verifiedAt > todayInValenca()) {
      ctx.addIssue({ code: 'custom', path: ['verifiedAt'], message: 'verifiedAt is in the future' });
    }
    l.departures.forEach((d, i) => {
      const sorted = [...d.times].sort();
      if (sorted.join() !== d.times.join()) {
        ctx.addIssue({ code: 'custom', path: ['departures', i, 'times'], message: 'times must be in order' });
      }
    });
  });

export type MunicipalBusLine = z.infer<typeof MunicipalBusLineSchema>;
