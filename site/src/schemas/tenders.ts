/**
 * Data contract for the purchases open for bids in Valença
 * (data/licitacoes.json, ADR 0050), read every day from the Portal Nacional
 * de Contratações Públicas (PNCP) by scripts/fetch-tenders.ts.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const stamp = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/); // Brasília time, no zone

export const TendersSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({ label: text, url: z.url({ protocol: /^https$/ }) }),
  /** null until the first run of the workflow. */
  checkedOn: z.iso.date().nullable(),
  tenders: z.array(
    z.object({
      id: text,
      buyer: text,
      modality: text,
      object: text,
      estimatedBRL: z.number().nonnegative().nullable(),
      /** Registro de preços: the value is a ceiling, not a purchase. */
      priceRegistry: z.boolean(),
      opens: stamp.nullable(),
      closes: stamp,
      status: text,
      pncpUrl: z.url({ protocol: /^https$/ }),
      systemUrl: z.url().nullable(),
    }),
  ),
});

export type Tenders = z.infer<typeof TendersSchema>;
export type Tender = Tenders['tenders'][number];
