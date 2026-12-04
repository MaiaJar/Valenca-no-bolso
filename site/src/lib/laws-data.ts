/** Reads data/laws at build time (Vite glob), validated by the contract. */
import { LawSchema, type Law } from '../schemas/law';
import { sortLaws } from './laws';

const files = import.meta.glob<{ default: unknown }>('../../../data/laws/*.json', { eager: true });

export function allLaws(): Law[] {
  return sortLaws(Object.values(files).map((f) => LawSchema.parse(f.default)));
}
