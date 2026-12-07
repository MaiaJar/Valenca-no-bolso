/**
 * Data contract for data/colleges.json (ADR 0061): courses offered in Valença
 * by institution, from the INEP Censo da Educação Superior.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const https = z.url({ protocol: /^https$/ });
const count = z.number().int().positive();

export const CollegesSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({ label: text, url: https, fileUrl: https, year: z.number().int().min(2020), checkedAt: z.iso.date() }),
  institutions: z
    .array(
      z.object({
        code: z.string().regex(/^\d+$/),
        name: text,
        acronym: text.optional(),
        network: z.enum(['publica', 'privada']),
        address: text.optional(),
        neighbourhood: text.optional(),
        courses: z
          .array(
            z.object({
              code: z.string().regex(/^\d+$/),
              name: text,
              degree: z.enum(['Bacharelado', 'Licenciatura', 'Tecnólogo', 'Bacharelado e licenciatura']).optional(),
              mode: z.enum(['presencial', 'a distância']),
              free: z.literal(true).optional(),
              seats: count.optional(),
              students: count.optional(),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export type Colleges = z.infer<typeof CollegesSchema>;
export type College = Colleges['institutions'][number];
