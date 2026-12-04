/**
 * Contracts of the Prefeitura whose text names a district (data/district-contracts.json,
 * ADR 0022). Written by scripts/fetch-contracts.ts from the PNCP open API.
 * It is a sample of spending, not the total per district: the budget has no such split.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);

export const DistrictContractsSchema = z.object({
  schemaVersion: z.literal(1),
  fetchedAt: z.iso.date(),
  period: z.object({ from: z.iso.date(), to: z.iso.date() }),
  all: z.object({ count: z.number().int().nonnegative(), value: z.number().nonnegative() }),
  districts: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z-]+$/),
        name: text,
        total: z.number().nonnegative(),
        contracts: z.array(
          z.object({
            id: text,
            signedAt: z.iso.date(),
            value: z.number().nonnegative(),
            // No CPF/CNPJ or "denominada <name>" left after cleaning.
            object: text.refine((t) => !/\b(CNPJ|CPF|denominad[ao])\b/i.test(t), 'object still names a supplier'),
            url: z.url({ protocol: /^https$/ }),
          }),
        ),
      }),
    )
    .length(5),
});

export type DistrictContracts = z.infer<typeof DistrictContractsSchema>;
