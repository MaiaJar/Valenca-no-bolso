/**
 * Data contract for data/tourism.json (ADR 0062): attractions from the
 * Prefeitura's page and lodging from the Cadastur.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const https = z.url({ protocol: /^https?$/ });
const source = z.object({ label: text, url: https, fileUrl: https.optional(), checkedAt: z.iso.date() });

export const TourismSchema = z.object({
  schemaVersion: z.literal(1),
  sources: z.object({ attractions: source, lodging: source }),
  attractions: z
    .array(
      z.object({
        name: text,
        district: text,
        price: text.optional(),
        free: z.boolean(),
        bookingRequired: z.boolean(),
        address: text.optional(),
        contact: text.optional(),
        booking: text.optional(),
        hours: text.optional(),
        site: text.optional(),
        instagram: text.optional(),
        note: text.optional(),
      }),
    )
    .min(1),
  lodging: z
    .array(
      z.object({
        name: text,
        kind: text,
        phone: z.string().regex(/^\(\d{2}\) \d{4,5}-\d{4}$/).optional(),
        site: https.optional(),
        rooms: z.number().int().positive().optional(),
      }),
    )
    .min(1),
});

export type Tourism = z.infer<typeof TourismSchema>;
