/** Feed of the purchases open for bids in Valença (ADR 0051): one entry per purchase. */
import type { APIRoute } from 'astro';
import raw from '../../../../data/licitacoes.json';
import { TendersSchema } from '../../schemas/tenders';
import { atomFeed, escapeXml } from '../../lib/feed';
import { brl } from '../../lib/boletim';
import { formatDate } from '../../lib/format';

export const GET: APIRoute = ({ site }) => {
  const data = TendersSchema.parse(raw);
  const pageUrl = new URL(`${import.meta.env.BASE_URL}licitacoes/`, site).href;
  const when = (s: string) => `${formatDate(s.slice(0, 10))}, às ${s.slice(11, 16).replace(':', 'h')}`;
  const xml = atomFeed({
    title: 'Licitações abertas em Valença',
    subtitle: 'Compras de órgãos públicos em Valença (RJ) recebendo proposta, pelo PNCP. Valença no Bolso.',
    pageUrl,
    feedUrl: `${pageUrl}feed.xml`,
    entries: data.tenders.map((t) => ({
      id: t.pncpUrl,
      title: `${t.buyer}: ${t.object.length > 110 ? `${t.object.slice(0, 107)}...` : t.object}`,
      url: t.pncpUrl,
      updated: (t.opens ?? data.checkedOn ?? t.closes).slice(0, 10),
      summary: `Propostas até ${when(t.closes)}. ${t.modality}. Situação: ${t.status}.`,
      html: [
        `<p>${escapeXml(t.object)}</p>`,
        `<p>Propostas até <strong>${escapeXml(when(t.closes))}</strong>.`,
        t.estimatedBRL !== null ? ` ${t.priceRegistry ? 'Valor máximo estimado' : 'Valor estimado'}: ${escapeXml(brl(t.estimatedBRL))}.` : '',
        ` ${escapeXml(t.modality)}. Situação: ${escapeXml(t.status)}.</p>`,
        `<p><a href="${escapeXml(t.pncpUrl)}">Edital no PNCP</a></p>`,
      ].join(''),
    })),
  });
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
