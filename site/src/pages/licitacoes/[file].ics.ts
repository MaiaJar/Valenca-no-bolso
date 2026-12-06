/** One .ics file per open purchase: the proposal deadline (ADR 0051). */
import type { APIRoute, GetStaticPaths } from 'astro';
import raw from '../../../../data/licitacoes.json';
import { TendersSchema } from '../../schemas/tenders';
import { icsFile, tenderFile, tenderItem } from '../../lib/calendar-file';

export const getStaticPaths = (() => {
  const data = TendersSchema.parse(raw);
  return data.tenders.map((t) => ({
    params: { file: tenderFile(t.id) },
    props: { item: tenderItem(t, data.checkedOn ?? t.closes.slice(0, 10)) },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(icsFile([props.item]), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
