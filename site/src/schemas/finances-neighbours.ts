/**
 * Data contract for data/finances-neighbours.json (ADR 0039): what Valença and
 * its neighbours spent in the last year all of them closed, by function, from
 * each one's DCA in the SICONFI (Tesouro Nacional).
 */
import { z } from 'zod';

const money = z.number().nonnegative();

export const FinancesNeighboursSchema = z.object({
  schemaVersion: z.literal(1),
  year: z.number().int().min(2015),
  fetchedAt: z.iso.date(),
  cities: z
    .array(
      z.object({
        name: z.string().min(1),
        ibge: z.number().int(),
        population: z.number().int().positive(),
        total: money,
        /** Function name ("Saúde") -> liquidated expenses. */
        functions: z.record(z.string(), money),
        source: z.url({ protocol: /^https$/ }),
      }),
    )
    .min(2),
});

export type FinancesNeighbours = z.infer<typeof FinancesNeighboursSchema>;
