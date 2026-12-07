/**
 * Data contract for data/where-to.json (ADR 0063): "Onde resolver", the
 * official way to get documents and services, online first. Curated by hand;
 * no local addresses are copied, so nothing goes stale: each way links to the
 * official page that lists the unit and the hours.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const Way = z
  .object({
    kind: z.enum(['online', 'telefone', 'presencial', 'site']),
    label: text,
    url: z.url({ protocol: /^https$/ }).optional(),
    path: z.string().regex(/^\/[a-z0-9/#-]*$/).optional(),
    phone: z.string().regex(/^\d{3}$|^\(\d{2}\) \d{4,5}-\d{4}$/).optional(),
  })
  .refine((w) => w.kind !== 'site' || w.path, { message: 'a site link needs a path' })
  .refine((w) => w.kind !== 'telefone' || w.phone, { message: 'a phone way needs a phone' });

export const WhereToSchema = z.object({
  schemaVersion: z.literal(1),
  checkedAt: z.iso.date(),
  intro: text,
  items: z
    .array(z.object({ id: slug, title: text, summary: text, ways: z.array(Way).min(1), words: z.array(text).min(1) }))
    .min(1)
    .refine((items) => new Set(items.map((i) => i.id)).size === items.length, { message: 'repeated id' }),
});

export type WhereTo = z.infer<typeof WhereToSchema>;
