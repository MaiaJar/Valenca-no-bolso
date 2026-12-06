/**
 * Writes data/district-contracts.json from the PNCP open API (ADR 0022):
 * every contract of the Prefeitura published from Jan 1st of last year to
 * today, grouped by the district its text names. The PNCP is slow, so each
 * page is tried a few times; a page that never answers stops the run rather
 * than publishing a partial list. It also writes data/contratos-recentes.json
 * (ADR 0052): the contracts signed since the first day of last month.
 */
import { writeFile } from 'node:fs/promises';
import { DistrictContractsSchema } from '../site/src/schemas/district-contracts.ts';
import { RecentContractsSchema } from '../site/src/schemas/recent-contracts.ts';
import { byDistrict, pageUrl, recentContracts, recentFrom, totalOf, type PncpRow } from './pncp.ts';
import { todayInValenca } from '../site/src/lib/dates.ts';

async function page(url: string): Promise<{ data: PncpRow[]; totalPaginas: number }> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'valenca-no-bolso (github.com/MaiaJar/Valenca-no-bolso)' },
        signal: AbortSignal.timeout(120_000),
      });
      if (res.status === 204) return { data: [], totalPaginas: 0 };
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as { data: PncpRow[]; totalPaginas: number };
    } catch (e) {
      if (attempt === 4) throw new Error(`${url}: ${e}`);
      await new Promise((r) => setTimeout(r, 10_000 * attempt));
    }
  }
}

const today = todayInValenca();
const from = `${Number(today.slice(0, 4)) - 1}-01-01`;
const rows: PncpRow[] = [];
// The API limits a query to one year, so each year is read on its own.
for (let year = Number(from.slice(0, 4)); year <= Number(today.slice(0, 4)); year++) {
  const start = `${year}0101`;
  const end = year === Number(today.slice(0, 4)) ? today.replaceAll('-', '') : `${year}1231`;
  const first = await page(pageUrl(start, end, 1));
  rows.push(...first.data);
  for (let p = 2; p <= first.totalPaginas; p++) rows.push(...(await page(pageUrl(start, end, p))).data);
}

const data = DistrictContractsSchema.parse({
  schemaVersion: 1,
  fetchedAt: today,
  period: { from, to: today },
  all: totalOf(rows),
  districts: byDistrict(rows),
});
await writeFile(new URL('../data/district-contracts.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
console.log(`${data.all.count} contratos; ` + data.districts.map((d) => `${d.name}: ${d.contracts.length}`).join(', '));

const recentStart = recentFrom(today);
const recent = RecentContractsSchema.parse({
  schemaVersion: 1,
  fetchedAt: today,
  period: { from: recentStart, to: today },
  contracts: recentContracts(rows, recentStart, today),
});
await writeFile(new URL('../data/contratos-recentes.json', import.meta.url), JSON.stringify(recent, null, 2) + '\n');
console.log(`${recent.contracts.length} contratos assinados desde ${recentStart}`);
