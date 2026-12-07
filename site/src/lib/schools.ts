/** Labels for the Escolas page (ADR 0058). Tested in tests/schools.test.ts. */
import type { School } from '../schemas/schools';

export const networkTitle: Record<School['network'], string> = {
  municipal: 'Municipais',
  estadual: 'Estaduais',
  federal: 'Federais',
  privada: 'Particulares',
};

export const stageLabel: Record<School['stages'][number], string> = {
  creche: 'Creche',
  'pre-escola': 'Pré-escola',
  'fundamental-1': 'Fundamental, 1º ao 5º ano',
  'fundamental-2': 'Fundamental, 6º ao 9º ano',
  medio: 'Ensino médio',
  tecnico: 'Curso técnico',
  eja: 'EJA (jovens e adultos)',
  especial: 'Educação especial',
};

/** "(24) 2453-1234" -> "tel:+552424531234". */
export function telHref(phone: string): string {
  return `tel:+55${phone.replace(/\D/g, '')}`;
}

/** District name as the Censo spells it for the town itself. */
export const SEDE = 'Valença (sede)';

/** District of a school, with the seat named so people recognise it. */
export function placeOf(school: Pick<School, 'district'>): string {
  const d = school.district?.trim();
  if (!d || /^valen[cç]a$/i.test(d)) return SEDE;
  return d;
}
