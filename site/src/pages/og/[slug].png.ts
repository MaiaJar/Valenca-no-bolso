import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { renderOgImage } from '../../lib/og';
import { effectiveStatus } from '../../lib/status';
import { todayInValenca } from '../../lib/dates';
import { statusLabel } from '../../lib/format';

export const getStaticPaths: GetStaticPaths = async () => {
  const entries = await getCollection('opportunities', ({ data }) => data.status !== 'draft');
  return entries.map((e) => ({ params: { slug: e.data.slug }, props: { opportunity: e.data } }));
};

export const GET: APIRoute = async ({ props }) => {
  const o = props.opportunity;
  const status = effectiveStatus(o, todayInValenca());
  const free = o.cost === 'free' ? ' · gratuito' : '';
  const png = await renderOgImage(o, `${statusLabel[status]}${free}`);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
