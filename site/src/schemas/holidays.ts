/**
 * Holidays in Valença (ADR 0046): national, state (RJ) and municipal, each
 * with its legal source. Kept as rules (a fixed day, or days from Easter) so
 * every year follows; dates are computed in lib/holidays.ts.
 * Pontos facultativos are not here: they change every year by decree.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);

export const HolidaysSchema = z
  .object({
    schemaVersion: z.literal(1),
    sources: z.array(
      z.object({ id: z.string().regex(/^[a-z0-9-]+$/), label: text, url: z.url(), checkedAt: z.iso.date() }),
    ).min(1),
    holidays: z
      .array(
        z.object({
          name: text,
          kind: z.enum(['nacional', 'estadual', 'municipal']),
          rule: z.union([
            z.object({ fixed: z.string().regex(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/) }).strict(),
            z.object({ easter: z.number().int().min(-60).max(70) }).strict(),
          ]),
          sourceId: text,
        }),
      )
      .min(1),
  })
  .superRefine((h, ctx) => {
    const ids = new Set(h.sources.map((s) => s.id));
    h.holidays.forEach((x, i) => {
      if (!ids.has(x.sourceId)) ctx.addIssue({ code: 'custom', path: ['holidays', i, 'sourceId'], message: 'unknown source' });
    });
  });

export type Holidays = z.infer<typeof HolidaysSchema>;
