/**
 * Pharmacy duty roster (data/pharmacy-duty.json, ADR 0024), transcribed from the
 * tables signed by the Prefeitura on 29/04/2026 and published on its portal.
 * "night": weekday nights, 21h to 8h of the next day. "sundaysAndHolidays":
 * day shift 8h to 21h (several pharmacies) and one pharmacy open 24 hours.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const id = z.string().regex(/^[a-z-]+$/);

export const PharmacyDutySchema = z
  .object({
    schemaVersion: z.literal(1),
    period: z.object({ from: z.iso.date(), to: z.iso.date() }),
    signedAt: z.iso.date(),
    source: z.object({ label: text, url: z.url({ protocol: /^https$/ }), checkedAt: z.iso.date() }),
    pharmacies: z.array(z.object({ id, name: text, place: text.optional() })).min(1),
    night: z.record(z.iso.date(), z.array(id).min(1)),
    sundaysAndHolidays: z.array(z.object({ date: z.iso.date(), day: z.array(id).min(1), night24: id })),
    sourceIssues: z.array(text).default([]),
  })
  .superRefine((d, ctx) => {
    const known = new Set(d.pharmacies.map((p) => p.id));
    const used = [...Object.values(d.night).flat(), ...d.sundaysAndHolidays.flatMap((s) => [...s.day, s.night24])];
    for (const u of used) if (!known.has(u)) ctx.addIssue({ code: 'custom', path: ['pharmacies'], message: `unknown pharmacy ${u}` });
    const special = new Set(d.sundaysAndHolidays.map((s) => s.date));
    for (const date of Object.keys(d.night)) {
      if (special.has(date)) ctx.addIssue({ code: 'custom', path: ['night', date], message: 'date is also a Sunday or holiday' });
      if (date < d.period.from || date > d.period.to) ctx.addIssue({ code: 'custom', path: ['night', date], message: 'outside the period' });
    }
  });

export type PharmacyDuty = z.infer<typeof PharmacyDutySchema>;
