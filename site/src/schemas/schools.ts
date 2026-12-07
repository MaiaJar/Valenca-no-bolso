/**
 * Data contract for data/schools.json (ADR 0058): open schools of Valença in
 * the INEP Censo Escolar, written by pipelines/boletim (schools command).
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const https = z.url({ protocol: /^https$/ });

export const SCHOOL_STAGES = ['creche', 'pre-escola', 'fundamental-1', 'fundamental-2', 'medio', 'tecnico', 'eja', 'especial'] as const;
export const SCHOOL_NETWORKS = ['municipal', 'estadual', 'federal', 'privada'] as const;

export const SchoolsSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({
    label: text,
    url: https,
    fileUrl: https,
    year: z.number().int().min(2020),
    checkedAt: z.iso.date(),
    /** Address and phone come from this older Censo (2025 microdata no longer carry them). */
    contactsYear: z.number().int().min(2020).optional(),
  }),
  schools: z
    .array(
      z.object({
        inep: z.string().regex(/^\d{8}$/),
        name: text,
        network: z.enum(SCHOOL_NETWORKS),
        stages: z.array(z.enum(SCHOOL_STAGES)),
        area: z.enum(['urbana', 'rural']).optional(),
        district: text.optional(),
        address: text.optional(),
        neighbourhood: text.optional(),
        cep: z.string().regex(/^\d{5}-\d{3}$/).optional(),
        phone: z.string().regex(/^\(\d{2}\) \d{4,5}-\d{4}$/).optional(),
      }),
    )
    .min(1),
});

export type Schools = z.infer<typeof SchoolsSchema>;
export type School = Schools['schools'][number];
