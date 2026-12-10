/**
 * Ready answers from "Pergunte às leis" in the site search (ADR 0068): when
 * every meaningful word of the search is in a common question (or in its
 * answer), the answer shows at the top, with a link to the cited articles.
 */
import { hasAllWords, keyWords } from './search-shortcuts';

export type LawAnswer = { id: string; question: string; answer: string };

export function answersFor(query: string, answers: LawAnswer[], max = 2): LawAnswer[] {
  if (!keyWords(query).length) return [];
  const inQuestion = answers.filter((a) => hasAllWords(a.question, query));
  const inAnswer = answers.filter((a) => !inQuestion.includes(a) && hasAllWords(`${a.question} ${a.answer}`, query));
  return [...inQuestion, ...inAnswer].slice(0, max);
}
