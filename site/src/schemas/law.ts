/**
 * Data contract for the laws of "Pergunte às leis" (data/laws/<slug>.json,
 * ADR 0021). Written by the laws pipeline (pipelines/boletim, `cli laws`)
 * from the consolidated PDFs on the Prefeitura's Legislação pages.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);

export const LawSchema = z
  .object({
    schemaVersion: z.literal(1),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    title: text,
    shortTitle: text,
    about: text,
    note: text.optional(),
    /** Laws read from the Prefeitura's year pages (ADR 0033); absent for the codes and the Lei Orgânica. */
    law: z
      .object({
        kind: z.enum(['ordinaria', 'complementar']),
        number: z.number().int().positive(),
        year: z.number().int().min(2000),
        date: z.iso.date().optional(),
      })
      .optional(),
    source: z.object({
      url: z.url({ protocol: /^https$/ }),
      listedOn: z.url({ protocol: /^https$/ }),
      checkedAt: z.iso.date(),
    }),
    articles: z
      .array(
        z.object({
          id: z.string().regex(/^art-\d+(-[a-z])?$/),
          label: z.string().regex(/^Art\. \d+º?(-[A-Z])?$/),
          page: z.number().int().positive(),
          path: z.array(text),
          text: text,
        }),
      )
      .min(1),
  })
  .superRefine((law, ctx) => {
    const ids = law.articles.map((a) => a.id);
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dupes.length) ctx.addIssue({ code: 'custom', path: ['articles'], message: `repeated ids: ${dupes.join(', ')}` });
  });

export type Law = z.infer<typeof LawSchema>;
export type LawArticle = Law['articles'][number];
