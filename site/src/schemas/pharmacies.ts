/**
 * Data contract for data/pharmacies.json (ADR 0065): active pharmacies of
 * Valença from the open CNPJ data, written by pipelines/boletim (pharmacies).
 */
import { z } from 'zod';

const text = z.string().trim().min(1);

export const PharmaciesSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({
    label: text,
    url: z.url({ protocol: /^https$/ }),
    fileUrl: z.url({ protocol: /^https$/ }),
    month: z.string().regex(/^\d{4}-\d{2}$/),
    checkedAt: z.iso.date(),
  }),
  pharmacies: z
    .array(
      z.object({
        name: text,
        kind: z.enum(['Farmácia e drogaria', 'Farmácia de manipulação', 'Farmácia homeopática']),
        address: text.optional(),
        neighbourhood: text.optional(),
        phone: z.string().regex(/^\(24\) \d{4,5}-\d{4}$/).optional(),
      }),
    )
    .min(1),
});

export type Pharmacies = z.infer<typeof PharmaciesSchema>;
