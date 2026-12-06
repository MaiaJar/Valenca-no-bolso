/**
 * Feed of the Boletim Oficial (ADR 0045): one entry per edition, newest 30,
 * with the acts grouped as on the page. Acts about people are only counted.
 */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { atomFeed, escapeXml } from '../../lib/feed';
import { explanation, groupActs, readable } from '../../lib/boletim';
import { formatDate } from '../../lib/format';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const GET: APIRoute = async ({ site }) => {
  const base = new URL(import.meta.env.BASE_URL, site).href;
  const pageUrl = `${base}boletim/`;
  const editions = (await getCollection('boletim'))
    .map((e) => e.data)
    .sort((a, b) => b.edition - a.edition)
    .slice(0, 30);
  const entries = editions.map((edition) => {
    const groups = groupActs(edition.acts);
    const summary = `${plural(edition.acts.length, 'ato', 'atos')}: ${groups
      .map((g) => `${g.title.toLowerCase()} (${g.acts.length})`)
      .join(', ')}.`;
    const html = [
      `<p><a href="${escapeXml(edition.url)}">PDF da edição ${edition.edition}</a>, ${plural(edition.pages, 'página', 'páginas')}.</p>`,
      ...groups.map((g) => {
        if (g.id === 'pessoas') {
          return `<h3>${escapeXml(g.title)}</h3><p>${plural(g.acts.length, 'ato', 'atos')} sobre servidores e contratados. Os nomes ficam só no PDF.</p>`;
        }
        const items = g.acts
          .slice(0, 15)
          .map((a) => {
            const title = a.kind === 'law' || a.kind === 'decree' ? a.title : readable(a.title);
            const text = explanation(a)?.text;
            return `<li><a href="${escapeXml(`${edition.url}#page=${a.page}`)}">${escapeXml(title)}</a>${text ? `: ${escapeXml(text)}` : ''}</li>`;
          })
          .join('');
        const more = g.acts.length > 15 ? `<p>E mais ${g.acts.length - 15} no PDF.</p>` : '';
        return `<h3>${escapeXml(g.title)}</h3><ul>${items}</ul>${more}`;
      }),
    ].join('');
    return {
      id: `${pageUrl}#ed-${edition.edition}`,
      title: `Boletim Oficial nº ${edition.edition}, de ${formatDate(edition.date)}`,
      url: `${pageUrl}#ed-${edition.edition}`,
      updated: edition.readAt,
      summary,
      html,
    };
  });
  const xml = atomFeed({
    title: 'Boletim Oficial de Valença, explicado',
    subtitle: 'Cada nova edição do Boletim Oficial da Prefeitura de Valença (RJ), separada por assunto. Valença no Bolso.',
    pageUrl,
    feedUrl: `${pageUrl}feed.xml`,
    entries,
  });
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
