/**
 * Purchases open for bids in Valença, from the PNCP public API (ADR 0050).
 * Pure parts here, tested in tests/pncp-tenders.test.ts; the fetch is in
 * scripts/fetch-tenders.ts. Object texts go through cleanObject (ADR 0022),
 * which drops the parts that may name a person.
 */
import { z } from 'zod';
import type { Tender } from '../site/src/schemas/tenders.ts';
import { cleanObject } from './pncp.ts';

export const VALENCA_IBGE = 3306107;
export const PNCP_PROPOSALS_API = 'https://pncp.gov.br/api/consulta/v1/contratacoes/proposta';
export const PNCP_SEARCH = 'https://pncp.gov.br/app/editais?status=recebendo_proposta&municipios=3306107';

/** Only the fields we use; anything else in the record is ignored. */
const RawRecord = z.object({
  numeroControlePNCP: z.string(),
  anoCompra: z.number(),
  sequencialCompra: z.number(),
  orgaoEntidade: z.object({ cnpj: z.string(), razaoSocial: z.string() }),
  unidadeOrgao: z.object({ codigoIbge: z.union([z.string(), z.number()]).optional(), nomeUnidade: z.string().optional() }).optional(),
  modalidadeNome: z.string(),
  objetoCompra: z.string(),
  valorTotalEstimado: z.number().nullable().optional(),
  srp: z.boolean().nullable().optional(),
  dataAberturaProposta: z.string().nullable().optional(),
  dataEncerramentoProposta: z.string().nullable(),
  situacaoCompraNome: z.string(),
  linkSistemaOrigem: z.string().nullable().optional(),
});

export const RawPage = z.object({
  data: z.array(z.unknown()).nullable().default([]),
  totalPaginas: z.number().optional(),
  totalRegistros: z.number().optional(),
});

const minute = (s?: string | null) => (s ? s.slice(0, 16) : null);
const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Plain names for the bodies that buy in Valença; others keep the official name from the PNCP. */
const PLAIN_NAMES: [RegExp, string][] = [
  [/^MUNICIPIO DE VALENCA\b/, 'Prefeitura de Valença'],
  [/^CAMARA MUNICIPAL DE VALENCA\b/, 'Câmara Municipal de Valença'],
  [/^COMANDO DO EXERCITO\b/, 'Exército Brasileiro'],
];

export function buyerName(razao: string): string {
  const r = razao.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
  return PLAIN_NAMES.find(([pattern]) => pattern.test(r))?.[1] ?? tidy(razao);
}

/** Records still open at `now` (YYYY-MM-DDTHH:MM, Brasília), soonest closing first. Bad records are skipped and returned apart. */
export function openTenders(records: unknown[], now: string): { tenders: Tender[]; skipped: number } {
  const tenders: Tender[] = [];
  let skipped = 0;
  for (const raw of records) {
    const r = RawRecord.safeParse(raw);
    if (!r.success) {
      skipped++;
      continue;
    }
    const x = r.data;
    const closes = minute(x.dataEncerramentoProposta);
    if (!closes || closes < now) continue;
    if (x.unidadeOrgao?.codigoIbge && Number(x.unidadeOrgao.codigoIbge) !== VALENCA_IBGE) continue;
    const cnpj = x.orgaoEntidade.cnpj.replace(/\D/g, '');
    const link = x.linkSistemaOrigem?.trim();
    tenders.push({
      id: x.numeroControlePNCP,
      buyer: buyerName(x.orgaoEntidade.razaoSocial),
      modality: tidy(x.modalidadeNome),
      object: cleanObject(x.objetoCompra),
      estimatedBRL: x.valorTotalEstimado && x.valorTotalEstimado > 0 ? x.valorTotalEstimado : null,
      priceRegistry: Boolean(x.srp),
      opens: minute(x.dataAberturaProposta),
      closes,
      status: tidy(x.situacaoCompraNome),
      pncpUrl: `https://pncp.gov.br/app/editais/${cnpj}/${x.anoCompra}/${x.sequencialCompra}`,
      systemUrl: link && /^https?:\/\//.test(link) ? link : null,
    });
  }
  tenders.sort((a, b) => a.closes.localeCompare(b.closes) || a.id.localeCompare(b.id));
  return { tenders, skipped };
}
