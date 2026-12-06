/**
 * Writes data/finances-neighbours.json (ADR 0039): the DCA of Valença and its
 * neighbours for the last year that all of them delivered. Run by the
 * "Finanças" workflow, which can reach the Tesouro's servers.
 */
import { writeFile } from 'node:fs/promises';
import { FinancesNeighboursSchema } from '../site/src/schemas/finances-neighbours.ts';
import { dcaUrl, fromDca, NEIGHBOURS, type Row } from './siconfi.ts';
import { todayInValenca } from '../site/src/lib/dates.ts';

async function rows(url: string): Promise<(Row & { instituicao?: string })[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'valenca-no-bolso (github.com/MaiaJar/Valenca-no-bolso)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return ((await res.json()) as { items: (Row & { instituicao?: string })[] }).items;
    } catch (e) {
      if (attempt === 3) throw new Error(`${url}: ${e}`);
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
}

const current = Number(todayInValenca().slice(0, 4));
for (const year of [current - 1, current - 2]) {
  const cities = [];
  for (const city of NEIGHBOURS) {
    const url = dcaUrl(year, city.ibge);
    const r = await rows(url);
    if (!r.length) break;
    // Guard against a wrong IBGE code: SICONFI names the entity in every row.
    if (!r[0].instituicao?.includes(city.name)) throw new Error(`${city.ibge}: SICONFI says "${r[0].instituicao}", expected ${city.name}`);
    const y = fromDca(r, url);
    cities.push({
      name: city.name,
      ibge: city.ibge,
      population: y.population,
      total: y.total,
      functions: Object.fromEntries(y.functions.map((f) => [f.name, f.value])),
      source: url,
    });
  }
  if (cities.length < NEIGHBOURS.length) {
    console.warn(`DCA ${year}: not every city delivered yet`);
    continue;
  }
  const data = FinancesNeighboursSchema.parse({ schemaVersion: 1, year, fetchedAt: todayInValenca(), cities });
  await writeFile(new URL('../data/finances-neighbours.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
  console.log(cities.map((c) => `${year} ${c.name}: ${c.population} hab., R$ ${c.total.toLocaleString('pt-BR')}`).join('\n'));
  break;
}
