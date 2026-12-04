/** Reads data/laws at build time (Vite glob), validated by the contract. */
import { LawSchema, type Law } from '../schemas/law';
import { sortLaws } from './laws';

const files = import.meta.glob<{ default: unknown }>('../../../data/laws/*.json', { eager: true });

export function allLaws(): Law[] {
  return sortLaws(Object.values(files).map((f) => LawSchema.parse(f.default)));
}

import { LawQuestionsSchema, type LawQuestions } from '../schemas/law-questions';

const questionFiles = import.meta.glob<{ default: unknown }>('../../../data/law-questions.json', { eager: true });

/** Reviewed common questions, or none before the first review. */
export function lawQuestions(): LawQuestions['questions'] {
  const file = Object.values(questionFiles)[0];
  return file ? LawQuestionsSchema.parse(file.default).questions : [];
}
