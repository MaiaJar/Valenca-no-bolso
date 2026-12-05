import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LawSchema, type Law } from '../site/src/schemas/law.ts';
import { citation, contents, paragraphs, pdfAt, sortLaws } from '../site/src/lib/laws.ts';

const dir = new URL('../data/laws/', import.meta.url);
const laws: Law[] = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => LawSchema.parse(JSON.parse(readFileSync(new URL(f, dir), 'utf8'))));

test('every law follows the contract and has articles in order', () => {
  assert.ok(laws.length >= 5);
  for (const law of laws) {
    const numbers = law.articles.map((a) => Number(a.id.split('-')[1]));
    assert.deepEqual(numbers, [...numbers].sort((a, b) => a - b), law.slug);
  }
});

test('citations, PDF pages and paragraphs', () => {
  const posturas = laws.find((l) => l.slug === 'codigo-de-posturas')!;
  const art18 = posturas.articles.find((a) => a.id === 'art-18')!;
  assert.equal(citation(posturas, art18), 'Art. 18 do Código de Posturas');
  assert.match(pdfAt(posturas, art18), /\.pdf#page=\d+$/);
  assert.ok(paragraphs(art18).length > 3);
  const organica = laws.find((l) => l.slug === 'lei-organica')!;
  assert.equal(citation(organica, organica.articles[0]), 'Art. 1º da Lei Orgânica');
  assert.ok(contents(organica).length > 5);
  assert.equal(sortLaws(laws)[0].slug, 'lei-organica');
});

test('laws of the year pages come after the codes, newest first, grouped by year', async () => {
  const { lawsByYear } = await import('../site/src/lib/laws.ts');
  const make = (slug: string, law?: { number: number; year: number }) =>
    ({ slug, title: slug, shortTitle: slug, about: 'x', source: {}, articles: [], ...(law ? { law: { kind: 'ordinaria', ...law } } : {}) }) as unknown as Law;
  const list = [make('lei-3900-2026', { number: 3900, year: 2026 }), make('codigo-de-obras'), make('lei-4060-2026', { number: 4060, year: 2026 }), make('lei-organica'), make('lei-10-2027', { number: 10, year: 2027 })];
  assert.deepEqual(sortLaws(list).map((l) => l.slug), ['lei-organica', 'codigo-de-obras', 'lei-10-2027', 'lei-4060-2026', 'lei-3900-2026']);
  assert.deepEqual(lawsByYear(list).map((g) => [g.year, g.laws.map((l) => l.slug)]), [[2027, ['lei-10-2027']], [2026, ['lei-4060-2026', 'lei-3900-2026']]]);
});
