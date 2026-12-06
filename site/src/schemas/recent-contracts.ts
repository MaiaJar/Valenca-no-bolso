/**
 * Contracts the Prefeitura signed recently (data/contratos-recentes.json,
 * ADR 0052). Written by scripts/fetch-contracts.ts from the PNCP open API,
 * with the monthly "Finanças" workflow. No supplier names are kept.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);

export const RecentContractsSchema = z.object({
  schemaVersion: z.literal(1),
  /** null until the first run. */
  fetchedAt: z.iso.date().nullable(),
  period: z.object({ from: z.iso.date(), to: z.iso.date() }).nullable(),
  contracts: z.array(
    z.object({
      id: text,
      signedAt: z.iso.date(),
      value: z.number().nonnegative(),
      kind: text.nullable(),
      object: text.refine((t) => !/\b(CNPJ|CPF|denominad[ao])\b/i.test(t), 'object still names a supplier'),
      url: z.url({ protocol: /^https$/ }),
    }),
  ),
});

export type RecentContracts = z.infer<typeof RecentContractsSchema>;
