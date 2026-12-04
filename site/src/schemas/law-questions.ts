/**
 * Common questions about the city's laws (data/law-questions.json, ADR 0023).
 * Answers are written by the model in CI from the cited articles only, and
 * reviewed in a pull request before they are published.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);

export const LawQuestionsSchema = z.object({
  schemaVersion: z.literal(1),
  questions: z.array(
    z.object({
      id: z.string().regex(/^[a-z0-9-]+$/),
      question: text,
      topic: text,
      answer: text.max(700).refine((t) => !t.includes('—'), 'no em dash'),
      cites: z.array(z.object({ law: z.string().regex(/^[a-z0-9-]+$/), article: z.string().regex(/^art-\d+(-[a-z])?$/) })).min(1),
      model: text,
      writtenAt: z.iso.date(),
    }),
  ),
});

export type LawQuestions = z.infer<typeof LawQuestionsSchema>;
