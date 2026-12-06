/** Feed of the opportunities (ADR 0045): one entry per page, updated when its data is checked again. */
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { atomFeed } from '../../lib/feed';

export const GET: APIRoute = async ({ site }) => {
  const base = new URL(import.meta.env.BASE_URL, site).href;
  const pageUrl = `${base}oportunidades/`;
  const all = (await getCollection('opportunities', ({ data }) => data.status !== 'draft'))
    .map((e) => e.data)
    .sort((a, b) => b.verifiedAt.localeCompare(a.verifiedAt));
  const xml = atomFeed({
    title: 'Oportunidades em Valença',
    subtitle: 'Cursos gratuitos, concursos, editais e programas para quem mora em Valença (RJ). Valença no Bolso.',
    pageUrl,
    feedUrl: `${pageUrl}feed.xml`,
    entries: all.map((o) => ({
      id: `${pageUrl}${o.slug}/`,
      title: o.question ? `${o.title}: ${o.question}` : o.title,
      url: `${pageUrl}${o.slug}/`,
      updated: o.verifiedAt,
      summary: o.summary,
    })),
  });
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
