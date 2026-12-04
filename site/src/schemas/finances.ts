/**
 * Data contract for public spending by function (data/finances.json, ADR 0020).
 * Written by scripts/fetch-finances.ts from the Tesouro Nacional's SICONFI API:
 * DCA (annual accounts) for closed years and RREO (bimonthly report) for the
 * current one. Values are "despesas liquidadas" in reais, excluding
 * intra-budget transfers, exactly as reported by the Prefeitura.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const money = z.number().nonnegative();

export const FinanceYearSchema = z
  .object({
    year: z.number().int().min(2015),
    report: z.enum(['DCA', 'RREO']),
    /** RREO only: last bimester included (1 = jan-fev ... 6 = nov-dez). */
    bimester: z.number().int().min(1).max(6).optional(),
    population: z.number().int().positive(),
    total: money,
    source: z.url({ protocol: /^https$/ }),
    functions: z
      .array(
        z.object({
          name: text,
          value: money,
          subfunctions: z.array(z.object({ name: text, value: money })),
        }),
      )
      .min(1),
  })
  .superRefine((y, ctx) => {
    if ((y.report === 'RREO') !== (y.bimester !== undefined)) {
      ctx.addIssue({ code: 'custom', path: ['bimester'], message: 'bimester is required for RREO and only for RREO' });
    }
    const sum = y.functions.reduce((s, f) => s + f.value, 0);
    if (Math.abs(sum - y.total) > 1) {
      ctx.addIssue({ code: 'custom', path: ['total'], message: `functions add up to ${sum.toFixed(2)}, not ${y.total}` });
    }
  });

export const FinancesSchema = z.object({
  schemaVersion: z.literal(1),
  entity: z.object({ name: text, ibge: z.number().int() }),
  fetchedAt: z.iso.date(),
  years: z.array(FinanceYearSchema).min(1),
});

export type Finances = z.infer<typeof FinancesSchema>;
export type FinanceYear = z.infer<typeof FinanceYearSchema>;
