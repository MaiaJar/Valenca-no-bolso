/**
 * Data contract for data/city-news.json (ADR 0066): the latest SINE list of
 * vacancies and recent bus notices from the Prefeitura's news, written by
 * pipelines/boletim (city-news).
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const news = z.url({ protocol: /^https$/ }).refine((u) => u.startsWith('https://valenca.rj.gov.br/'));

export const CityNewsSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({ label: text, url: news, checkedAt: z.iso.date() }),
  jobs: z.object({ title: text, date: z.iso.date(), url: news, text: z.array(text).min(1) }).nullable(),
  bus: z.array(z.object({ title: text, date: z.iso.date(), url: news, summary: z.string(), video: z.literal(true).optional() })),
});

export type CityNews = z.infer<typeof CityNewsSchema>;

/** Days between two ISO dates. */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
