/**
 * Data contract for the Boletim Oficial (ADR 0014).
 * data/boletim/<edition>.json is written by pipelines/boletim (never by hand)
 * and reaches the site through a pull request.
 *
 * What is stored: the edition, a link to its PDF and one entry per act with
 * page, kind, title and, when the act is about a subject and not a person,
 * a short subject and the amount. No raw text and no names of people.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const isoDate = z.iso.date();
const pdfUrl = z.url({ protocol: /^https$/ }).regex(/^https:\/\/gestor\.valenca\.rj\.gov\.br\/uploads\/files\/valenca\/BO_[A-Za-z0-9_]+\.pdf$/);
const CPF = /(?<!\d)\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?!\d)/;

export const ACT_KINDS = [
  'law', 'decree', 'ordinance', 'resolution', 'contract', 'procurement',
  'selection', 'personnel', 'correction', 'notice', 'other',
] as const;

export const BOLETIM_TOPICS = [
  'educacao', 'saude', 'assistencia-social', 'obras-e-urbanismo', 'transito-e-transporte',
  'cultura-e-turismo', 'esporte-e-lazer', 'meio-ambiente', 'agricultura', 'financas-e-orcamento',
  'administracao', 'seguranca', 'outros',
] as const;

export const BoletimActSchema = z.object({
  /** <edition>-<order in the edition>, e.g. 2171-003 */
  id: z.string().regex(/^\d+-\d{3}$/),
  page: z.number().int().positive(),
  kind: z.enum(ACT_KINDS),
  title: text,
  section: text.optional(),
  subject: text.max(320).optional(),
  amountBRL: z.number().nonnegative().optional(),
  /** Plain-language summary written by a model and reviewed in the pull request. */
  summary: text.max(400).optional(),
  topic: z.enum(BOLETIM_TOPICS).optional(),
});

export const BoletimEditionSchema = z
  .object({
    schemaVersion: z.literal(1),
    edition: z.number().int().positive(),
    date: isoDate,
    url: pdfUrl,
    /** Same edition uploaded again under another file name. */
    otherUrls: z.array(pdfUrl).default([]),
    pages: z.number().int().positive(),
    readAt: isoDate,
    acts: z.array(BoletimActSchema),
    /** Set when every act that gets a summary was sent to the model. */
    summarizedAt: isoDate.optional(),
    summaryModel: text.optional(),
  })
  .superRefine((e, ctx) => {
    e.acts.forEach((act, i) => {
      if (!act.id.startsWith(`${e.edition}-`)) {
        ctx.addIssue({ code: 'custom', path: ['acts', i, 'id'], message: 'act id must start with the edition number' });
      }
      if (act.page > e.pages) ctx.addIssue({ code: 'custom', path: ['acts', i, 'page'], message: 'page beyond the edition' });
      if ((act.summary === undefined) !== (act.topic === undefined)) {
        ctx.addIssue({ code: 'custom', path: ['acts', i, 'topic'], message: 'summary and topic go together' });
      }
      if (act.summary?.includes('—')) ctx.addIssue({ code: 'custom', path: ['acts', i, 'summary'], message: 'no em dash' });
      for (const field of ['title', 'subject', 'summary'] as const) {
        if (CPF.test(act[field] ?? '')) ctx.addIssue({ code: 'custom', path: ['acts', i, field], message: 'contains a CPF' });
      }
    });
    if (e.readAt < e.date) ctx.addIssue({ code: 'custom', path: ['readAt'], message: 'read before it was published' });
  });

export type BoletimEdition = z.infer<typeof BoletimEditionSchema>;
export type BoletimAct = z.infer<typeof BoletimActSchema>;
