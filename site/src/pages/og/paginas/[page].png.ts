import type { APIRoute, GetStaticPaths } from 'astro';
import { renderPageOgImage } from '../../../lib/og';
import { PAGE_PREVIEWS } from '../../../lib/og-pages';

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(PAGE_PREVIEWS).map(([page, p]) => ({ params: { page }, props: p }));

export const GET: APIRoute = async ({ props }) => {
  const png = await renderPageOgImage(props.title, props.line);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
