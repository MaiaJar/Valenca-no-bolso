/**
 * Helpers for the Boletim Oficial page. Pure functions, tested in
 * tests/boletim.test.ts.
 */
import type { BoletimAct, BoletimEdition } from '../schemas/boletim';

export const KIND_GROUPS = [
  { id: 'selecao', title: 'Concursos e processos seletivos', kinds: ['selection'] },
  { id: 'normas', title: 'Leis, decretos e resoluções', kinds: ['law', 'decree', 'resolution', 'correction'] },
  { id: 'editais', title: 'Editais e atas', kinds: ['notice'] },
  { id: 'gastos', title: 'Compras, contratos e convênios', kinds: ['procurement', 'contract'] },
  { id: 'pessoas', title: 'Portarias e contratações de pessoal', kinds: ['ordinance', 'personnel'] },
  { id: 'outros', title: 'Outros', kinds: ['other'] },
] as const;

const MONTH_NAMES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** Months that have editions, newest first: { value: '2026-10', label: 'outubro de 2026', editions: 14 }. */
export function editionMonths(editions: { date: string }[]) {
  const count = new Map<string, number>();
  for (const e of editions) count.set(e.date.slice(0, 7), (count.get(e.date.slice(0, 7)) ?? 0) + 1);
  return [...count]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([value, editions]) => {
      const [y, m] = value.split('-');
      return { value, label: `${MONTH_NAMES[Number(m) - 1]} de ${y}`, editions };
    });
}

/** Kind groups that appear in at least one edition, in page order, with how many acts each has. */
export function presentGroups(editions: { acts: BoletimAct[] }[]) {
  const all = editions.flatMap((e) => e.acts);
  return groupActs(all).map(({ id, title, acts }) => ({ id, title, count: acts.length }));
}

/** Link straight to the page of the act inside the PDF. */
export function pdfPage(url: string, page: number): string {
  return `${url}#page=${page}`;
}

export function groupActs(acts: BoletimAct[]) {
  return KIND_GROUPS.map((g) => ({
    ...g,
    acts: acts.filter((a) => (g.kinds as readonly string[]).includes(a.kind)),
  })).filter((g) => g.acts.length > 0);
}

/** Acts of some kinds across editions, newest edition first, without repeats. */
export function latest(editions: BoletimEdition[], kinds: string[], limit: number) {
  const seen = new Set<string>();
  const out: { act: BoletimAct; edition: BoletimEdition }[] = [];
  for (const edition of [...editions].sort((a, b) => b.edition - a.edition)) {
    for (const act of edition.acts) {
      const key = act.title + (act.subject ?? '');
      if (!kinds.includes(act.kind) || seen.has(key)) continue;
      seen.add(key);
      out.push({ act, edition });
      if (out.length === limit) return out;
    }
  }
  return out;
}

export const TOPIC_LABELS: Record<string, string> = {
  educacao: 'Educação', saude: 'Saúde', 'assistencia-social': 'Assistência social',
  'obras-e-urbanismo': 'Obras e urbanismo', 'transito-e-transporte': 'Trânsito e transporte',
  'cultura-e-turismo': 'Cultura e turismo', 'esporte-e-lazer': 'Esporte e lazer', 'meio-ambiente': 'Meio ambiente',
  agricultura: 'Agricultura', 'financas-e-orcamento': 'Finanças e orçamento', administracao: 'Administração',
  seguranca: 'Segurança', outros: 'Outros',
};

/** What to show under an act: the reviewed summary when there is one, else the subject. */
export function explanation(act: BoletimAct): { text: string; byModel: boolean } | null {
  if (act.summary) return { text: act.summary, byModel: true };
  if (act.subject) return { text: readable(act.subject), byModel: false };
  return null;
}

export function brl(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Words that stay capitalised when an all-caps text is made readable. */
const KEEP = new Set([
  'valença', 'rj', 'conservatória', 'juparanã', 'parapeúna', 'pentagna', 'isabel', 'preto',
  'barão', 'brasil', 'sus', 'pmv', 'sme', 'smct', 'sad', 'cbd', 'libras', 'previ', 'cmas', 'pnab', 'pss', 'smaees', 'smpg',
]);
const ROMAN = /^(i{1,3}|iv|vi{0,3}|ix|xi{0,3})$/;

/**
 * The Boletim writes many subjects in capitals. Turn those into sentence
 * case so they can be read; text with normal casing is left alone.
 */
export function readable(text: string): string {
  const letters = text.replace(/[^A-Za-zÀ-ÿ]/g, '');
  const upper = letters.replace(/[^A-ZÀ-Þ]/g, '').length;
  if (letters.length === 0 || upper / letters.length < 0.8) return text;
  const lower = text.toLocaleLowerCase('pt-BR');
  const words = lower.replace(/[\p{L}]+/gu, (w) =>
    ROMAN.test(w) && w !== 'i' && w !== 'v' && w !== 'x'
      ? w.toLocaleUpperCase('pt-BR')
      : KEEP.has(w) ? (w.length <= 4 && w !== 'rio' ? w.toLocaleUpperCase('pt-BR') : w[0].toLocaleUpperCase('pt-BR') + w.slice(1)) : w,
  );
  return words.replace(/^(\P{L}*)(\p{L})/u, (_, pre, c) => pre + c.toLocaleUpperCase('pt-BR'));
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ');

/** Acts whose title contains one of the phrases, newest edition first. */
export function actsMatching(editions: BoletimEdition[], phrases: string[]) {
  const wanted = phrases.map(fold);
  const out: { act: BoletimAct; edition: BoletimEdition }[] = [];
  for (const edition of [...editions].sort((a, b) => b.edition - a.edition)) {
    for (const act of edition.acts) {
      if (wanted.some((p) => fold(act.title).includes(p))) out.push({ act, edition });
    }
  }
  return out;
}

export interface LawEntry {
  /** "4.070/2026" */
  number: string;
  act: BoletimAct;
  edition: BoletimEdition;
  /** Other editions where the same law was published again (errata, republication). */
  alsoIn: BoletimEdition[];
}

/** "LEI N.º 4.070/2026" -> "4.070/2026" (also "LEI N 0 3.991/2026"). */
export function lawNumber(title: string): string | null {
  const m = title.match(/(\d{1,2}\.?\d{3})\s*\/\s*(\d{4})/);
  return m ? `${m[1].replace(/^(\d{1,2})(\d{3})$/, '$1.$2')}/${m[2]}` : null;
}

/** Laws published in the Boletim, one entry per law, highest number first. */
export function laws(editions: BoletimEdition[]): LawEntry[] {
  const byNumber = new Map<string, LawEntry>();
  for (const edition of [...editions].sort((a, b) => b.edition - a.edition)) {
    for (const act of edition.acts) {
      if (act.kind !== 'law') continue;
      const number = lawNumber(act.title);
      if (!number) continue;
      const found = byNumber.get(number);
      if (!found) byNumber.set(number, { number, act, edition, alsoIn: [] });
      else {
        found.alsoIn.push(edition);
        // Keep the copy that has a reviewed summary.
        if (!found.act.summary && act.summary) Object.assign(found, { act, edition });
      }
    }
  }
  const key = (n: string) => {
    const [num, year] = n.split('/');
    return Number(year) * 100000 + Number(num.replace('.', ''));
  };
  return [...byNumber.values()].sort((a, b) => key(b.number) - key(a.number));
}

/**
 * The Boletim usually comes out several times a week; after this many days
 * without a new edition on the Prefeitura's page the site says so (ADR 0056).
 */
export const QUIET_DAYS = 14;

/**
 * Since November 2026 the Prefeitura publishes the Boletim on its
 * transparency portal instead of the 2026 page (Ouvidoria, 14/12/2026;
 * ADR 0069). The list there is loaded by JavaScript, so it is linked, not read yet.
 */
export const TRANSPARENCY_BOLETIM_URL = 'https://portaltransparencia.valenca.rj.gov.br/?serv=3477';

/** Whole days between two ISO dates (YYYY-MM-DD), counted in calendar days. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}
