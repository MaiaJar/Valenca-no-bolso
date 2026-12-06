/**
 * Contracts of the Prefeitura that name a district, from the PNCP open API
 * (ADR 0022). Pure functions, tested with real rows in tests/fixtures.
 */
export const PNCP_API = 'https://pncp.gov.br/api/consulta/v1/contratos';
export const PREFEITURA_CNPJ = '29076130000190';

export interface PncpRow {
  anoContrato: number;
  sequencialContrato: number;
  numeroControlePNCP: string;
  dataAssinatura: string;
  valorGlobal: number | null;
  objetoContrato: string;
  orgaoEntidade: { cnpj: string };
  tipoContrato?: { nome?: string } | null;
}

/** The five districts besides the seat. Patterns match the names as written in contract texts. */
export const DISTRICTS = [
  { id: 'barao-de-juparana', name: 'Barão de Juparanã', pattern: /bar[ãa]o\s+de\s+jupara/i },
  { id: 'conservatoria', name: 'Conservatória', pattern: /conservat[óo]ria/i },
  { id: 'parapeuna', name: 'Parapeúna', pattern: /parape[úu]na/i },
  { id: 'pentagna', name: 'Pentagna', pattern: /pentagna/i },
  { id: 'santa-isabel', name: 'Santa Isabel do Rio Preto', pattern: /santa\s+isabel/i },
] as const;

/**
 * Contract text without the parts that may name a person (MEI suppliers are
 * named after their owner): everything from "denominada", "CNPJ", "CPF" or
 * "representada" on is dropped. Line breaks and broken quotes are tidied.
 */
export function cleanObject(text: string): string {
  const cut = text.split(/\b(denominad[ao]s?|CNPJ|CPF|representad[ao]s?|inscrit[ao]\s+no)\b/i)[0];
  return cut
    .replace(/\?([^?]{2,80})\?/g, '"$1"')
    .replace(/\s+/g, ' ')
    .replace(/[\s,;:–-]+$/, '')
    .trim();
}

export function contractUrl(row: PncpRow): string {
  return `https://pncp.gov.br/app/contratos/${row.orgaoEntidade.cnpj}/${row.anoContrato}/${row.sequencialContrato}`;
}

export interface DistrictContract {
  id: string;
  signedAt: string;
  value: number;
  object: string;
  url: string;
}

/** One list per district, newest first. A contract that names two districts appears in both. */
export function byDistrict(rows: PncpRow[]) {
  const seen = new Set<string>();
  const unique = rows.filter((r) => !seen.has(r.numeroControlePNCP) && seen.add(r.numeroControlePNCP));
  return DISTRICTS.map((d) => {
    const contracts: DistrictContract[] = unique
      .filter((r) => d.pattern.test(r.objetoContrato))
      .map((r) => ({
        id: r.numeroControlePNCP,
        signedAt: r.dataAssinatura,
        value: r.valorGlobal ?? 0,
        object: cleanObject(r.objetoContrato),
        url: contractUrl(r),
      }))
      .sort((a, b) => b.signedAt.localeCompare(a.signedAt));
    return { id: d.id, name: d.name, total: Math.round(contracts.reduce((s, c) => s + c.value, 0) * 100) / 100, contracts };
  });
}

export function totalOf(rows: PncpRow[]): { count: number; value: number } {
  const seen = new Set<string>();
  const unique = rows.filter((r) => !seen.has(r.numeroControlePNCP) && seen.add(r.numeroControlePNCP));
  return { count: unique.length, value: Math.round(unique.reduce((s, r) => s + (r.valorGlobal ?? 0), 0) * 100) / 100 };
}

export const pageUrl = (from: string, to: string, page: number) =>
  `${PNCP_API}?dataInicial=${from}&dataFinal=${to}&cnpjOrgao=${PREFEITURA_CNPJ}&pagina=${page}&tamanhoPagina=50`;

export interface RecentContract {
  id: string;
  signedAt: string;
  value: number;
  kind: string | null;
  object: string;
  url: string;
}

/**
 * Contracts signed on or after `from` (ADR 0052), newest first, duplicates
 * once. Supplier names are not kept, as in byDistrict: some suppliers are
 * people (MEI), and the PNCP page linked has the full record.
 */
export function recentContracts(rows: PncpRow[], from: string, to: string): RecentContract[] {
  const seen = new Set<string>();
  return rows
    .filter((r) => !seen.has(r.numeroControlePNCP) && seen.add(r.numeroControlePNCP))
    .filter((r) => r.dataAssinatura >= from && r.dataAssinatura <= to)
    .map((r) => ({
      id: r.numeroControlePNCP,
      signedAt: r.dataAssinatura.slice(0, 10),
      value: r.valorGlobal ?? 0,
      kind: r.tipoContrato?.nome?.trim() || null,
      object: cleanObject(r.objetoContrato),
      url: contractUrl(r),
    }))
    .sort((a, b) => b.signedAt.localeCompare(a.signedAt) || b.value - a.value);
}

/** From the first day of the previous month: a monthly run on the 5th covers the last month and the days since. */
export function recentFrom(today: string): string {
  const [y, m] = today.split('-').map(Number);
  const prev = m === 1 ? [y - 1, 12] : [y, m - 1];
  return `${prev[0]}-${String(prev[1]).padStart(2, '0')}-01`;
}
