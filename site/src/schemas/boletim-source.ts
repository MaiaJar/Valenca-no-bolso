/**
 * Data contract for data/boletim-source.json (ADR 0056): the newest edition
 * listed on the Prefeitura's Boletim page and the day it was checked. Written
 * every day by the "Boletim Oficial" workflow (pipelines/boletim, source-status).
 */
import { z } from 'zod';

const day = z.iso.date();
const https = z.url({ protocol: /^https$/ });

export const BoletimSourceSchema = z.object({
  schemaVersion: z.literal(1),
  listUrl: https,
  latest: z.object({ edition: z.number().int().positive(), date: day, url: https }),
  checkedAt: day,
});

export type BoletimSource = z.infer<typeof BoletimSourceSchema>;
