/**
 * Writes data/licitacoes.json with the purchases open for bids in Valença,
 * from the PNCP (ADR 0050). Run every day by the "Licitações abertas"
 * workflow, which can reach pncp.gov.br. The file changes only when the list
 * or the day changes.
 *   npx tsx scripts/fetch-tenders.ts
 */
import { writeFile } from 'node:fs/promises';
import { TendersSchema } from '../site/src/schemas/tenders.ts';
import { PNCP_PROPOSALS_API, PNCP_SEARCH, RawPage, VALENCA_IBGE, openTenders } from './pncp-tenders.ts';

const fmt = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});
const now = fmt.format(new Date()).replace(' ', 'T');
const today = now.slice(0, 10);
// Proposals can stay open for months; a year ahead covers them.
const until = `${Number(today.slice(0, 4)) + 1}${today.slice(5, 7)}${today.slice(8, 10)}`;

// The PNCP answers 503 for a few minutes at a time, mostly early in the
// morning. Five tries 30 s, 1, 2 and 4 min apart ride out most of those
// windows (about 7.5 min in all) and stay inside the job's timeout.
const RETRY_DELAYS_MS = [30_000, 60_000, 120_000, 240_000];

async function page(n: number) {
  const url = `${PNCP_PROPOSALS_API}?dataFinal=${until}&codigoMunicipioIbge=${VALENCA_IBGE}&pagina=${n}&tamanhoPagina=50`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'valenca-no-bolso (github.com/MaiaJar/Valenca-no-bolso)' } });
      // The API answers 204 with no body when nothing matches.
      if (res.status === 204) return { data: [], totalPaginas: 0 };
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return RawPage.parse(await res.json());
    } catch (e) {
      if (attempt > RETRY_DELAYS_MS.length) throw new Error(`${url}: ${e}`);
      console.error(`PNCP page ${n}, try ${attempt} failed (${e}); trying again.`);
      await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt - 1]));
    }
  }
}

const records: unknown[] = [];
const first = await page(1);
records.push(...(first.data ?? []));
for (let n = 2; n <= Math.min(first.totalPaginas ?? 1, 20); n++) records.push(...((await page(n)).data ?? []));

const { tenders, skipped } = openTenders(records, now);
if (records.length > 0 && skipped === records.length) {
  throw new Error(`PNCP: none of the ${records.length} records had the expected fields; the API may have changed.`);
}
const data = TendersSchema.parse({
  schemaVersion: 1,
  source: { label: 'Portal Nacional de Contratações Públicas (PNCP)', url: PNCP_SEARCH },
  checkedOn: today,
  tenders,
});
await writeFile(new URL('../data/licitacoes.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
console.log(`${records.length} registros do PNCP, ${tenders.length} com proposta aberta${skipped ? `, ${skipped} ignorados por formato` : ''}.`);
for (const t of tenders) console.log(`- ${t.closes} | ${t.buyer} | ${t.status} | ${t.object.slice(0, 90)}`);
