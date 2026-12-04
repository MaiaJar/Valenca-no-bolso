/** Loading and linking the laws of "Pergunte às leis" (ADR 0021). Tested in tests/laws.test.ts. */
import type { Law, LawArticle } from '../schemas/law';

/** Order of the laws on the page: the main ones first, amendments after the Lei Orgânica. */
export const LAW_ORDER = [
  'lei-organica',
  'emenda-lei-organica-28-2024',
  'emenda-lei-organica-29-2025',
  'codigo-de-posturas',
  'codigo-tributario',
  'codigo-ambiental',
  'codigo-de-obras',
];

export function sortLaws(laws: Law[]): Law[] {
  const rank = (slug: string) => (LAW_ORDER.includes(slug) ? LAW_ORDER.indexOf(slug) : LAW_ORDER.length);
  return [...laws].sort((a, b) => rank(a.slug) - rank(b.slug));
}

/** The PDF opened at the page where the article starts. */
export function pdfAt(law: Law, article: LawArticle): string {
  return `${law.source.url}#page=${article.page}`;
}

/** "Art. 18 do Código de Posturas". */
export function citation(law: Law, article: LawArticle): string {
  const of = /^(Lei|Emenda)/.test(law.shortTitle) ? 'da' : 'do';
  return `${article.label} ${of} ${law.shortTitle}`;
}

/** Paragraphs of the article text (incisos and parágrafos on their own lines). */
export function paragraphs(article: LawArticle): string[] {
  return article.text.split('\n').filter(Boolean);
}

/** Main headings of a law, in order, with the first article under each (for the table of contents). */
export function contents(law: Law): { heading: string; firstId: string; count: number }[] {
  const out: { heading: string; firstId: string; count: number }[] = [];
  for (const a of law.articles) {
    const heading = a.path.slice(0, 2).join(' · ') || 'Disposições iniciais';
    const last = out.at(-1);
    if (last && last.heading === heading) last.count++;
    else out.push({ heading, firstId: a.id, count: 1 });
  }
  return out;
}
