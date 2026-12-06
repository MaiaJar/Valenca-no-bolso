/** One .ics file per dated step of each opportunity's timeline (ADR 0044). */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { icsFile, stepItem } from '../../../lib/calendar-file';

export const getStaticPaths = (async () => {
  const entries = await getCollection('opportunities', ({ data }) => data.status !== 'draft');
  return entries.flatMap(({ data: o }) => {
    const pageUrl = new URL(`${import.meta.env.BASE_URL}oportunidades/${o.slug}/`, import.meta.env.SITE).href;
    return o.timeline.flatMap((step, i) => {
      const item = stepItem(o, step, i, pageUrl);
      return item ? [{ params: { slug: o.slug, file: `etapa-${i + 1}` }, props: { item } }] : [];
    });
  });
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(icsFile([props.item]), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
