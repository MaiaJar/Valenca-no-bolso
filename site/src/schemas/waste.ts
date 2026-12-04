/**
 * Data contract for the waste collection schedule (data/waste-collection.json,
 * ADR 0019). The Prefeitura publishes it only as images, one page per day of
 * the week; the places are transcribed by hand, exactly as written there.
 */
import { z } from 'zod';
import { todayInValenca } from '../lib/dates';

const text = z.string().trim().min(1);

export const WASTE_DAYS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'] as const;
export const WASTE_SHIFTS = ['manha', 'tarde', 'noite', 'distritos', 'dia'] as const;

export const WasteCollectionSchema = z
  .object({
    schemaVersion: z.literal(1),
    source: z.object({ label: text, url: z.url({ protocol: /^https$/ }), checkedAt: z.iso.date() }),
    days: z
      .array(
        z.object({
          day: z.enum(WASTE_DAYS),
          note: text.optional(),
          shifts: z
            .array(z.object({ shift: z.enum(WASTE_SHIFTS), places: z.array(text).min(1) }))
            .min(1),
        }),
      )
      .length(7),
  })
  .superRefine((w, ctx) => {
    if (w.source.checkedAt > todayInValenca()) {
      ctx.addIssue({ code: 'custom', path: ['source', 'checkedAt'], message: 'checkedAt is in the future' });
    }
    const days = w.days.map((d) => d.day);
    if (new Set(days).size !== 7) ctx.addIssue({ code: 'custom', path: ['days'], message: 'each day once' });
  });

export type WasteCollection = z.infer<typeof WasteCollectionSchema>;
