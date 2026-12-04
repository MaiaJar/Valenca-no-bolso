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
