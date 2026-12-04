/**
 * Writes data/finances.json from the SICONFI API (ADR 0020): the DCA of the
 * last two closed years and the latest RREO of the current year. Run by the
 * "Finanças" workflow, which can reach the Tesouro's servers.
 *   tsx scripts/fetch-finances.ts [--year 2026]
 */
import { writeFile } from 'node:fs/promises';
import { FinancesSchema, type FinanceYear } from '../site/src/schemas/finances.ts';
import { fromDca, fromRreo, dcaUrl, rreoUrl, VALENCA, type Row } from './siconfi.ts';
import { todayInValenca } from '../site/src/lib/dates.ts';

async function rows(url: string): Promise<Row[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'valenca-no-bolso (github.com/MaiaJar/Valenca-no-bolso)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return ((await res.json()) as { items: Row[] }).items;
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${e}`);
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
}

const arg = process.argv.indexOf('--year');
const current = arg > 0 ? Number(process.argv[arg + 1]) : Number(todayInValenca().slice(0, 4));
const years: FinanceYear[] = [];

for (let b = 6; b >= 1; b--) {
  const r = await rows(rreoUrl(current, b));
  if (r.length) {
    years.push(fromRreo(r, b, rreoUrl(current, b)));
    break;
  }
}
for (const y of [current - 1, current - 2]) {
  const r = await rows(dcaUrl(y));
  if (r.length) years.push(fromDca(r, dcaUrl(y)));
  else console.warn(`DCA ${y}: not delivered yet`);
}

const data = FinancesSchema.parse({
  schemaVersion: 1,
  entity: { name: 'Prefeitura Municipal de Valença - RJ', ibge: VALENCA },
  fetchedAt: todayInValenca(),
  years,
});
await writeFile(new URL('../data/finances.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
console.log(years.map((y) => `${y.report} ${y.year}${y.bimester ? ` b${y.bimester}` : ''}: R$ ${y.total.toLocaleString('pt-BR')}`).join('\n'));
