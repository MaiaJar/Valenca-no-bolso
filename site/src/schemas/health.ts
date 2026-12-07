/**
 * Data contract for data/health.json (ADR 0060): health services of Valença
 * from the CNES, written by pipelines/boletim (health command).
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const url = z.url({ protocol: /^(https|ftp)$/ });

export const HEALTH_GROUPS = ['urgencia', 'hospital', 'posto', 'publico', 'clinica', 'exames'] as const;
export const HEALTH_SECTORS = ['publico', 'filantropico', 'particular'] as const;

export const HealthSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({
    label: text,
    url,
    fileUrl: url,
    month: z.string().regex(/^\d{4}-\d{2}$/),
    checkedAt: z.iso.date(),
  }),
  services: z
    .array(
      z.object({
        cnes: z.string().regex(/^\d{7}$/),
        name: text,
        kind: text,
        group: z.enum(HEALTH_GROUPS),
        sector: z.enum(HEALTH_SECTORS),
        address: text.optional(),
        neighbourhood: text.optional(),
        phone: z.string().regex(/^\(24\) \d{4,5}-\d{4}$/).optional(),
        open24h: z.literal(true).optional(),
      }),
    )
    .min(1),
});

export type Health = z.infer<typeof HealthSchema>;
export type HealthService = Health['services'][number];
