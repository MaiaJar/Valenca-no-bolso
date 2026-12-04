import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spaceTags } from '../scripts/search-source.ts';

const text = (html: string) => spaceTags(html).replace(/<[^>]+>/g, '');

test('separates neighbouring inline elements', () => {
  assert.equal(text('<a><span>Telefones</span><span>192, 193</span></a>'), 'Telefones 192, 193');
});

test('separates a term from its definition', () => {
  assert.equal(text('<dl><div><dt>Gasto em 2025</dt><dd>R$ 395,0 milhões</dd></div></dl>'), 'Gasto em 2025 R$ 395,0 milhões');
});

test('leaves block endings alone, so Pagefind can still add its period', () => {
  const html = '<ul><li><a href="/a">Farmácia</a></li><li><a href="/b">Coleta</a></li></ul>';
  assert.equal(spaceTags(html), '<ul><li><a href="/a">Farmácia</a></li><li><a href="/b">Coleta</a></li></ul>');
});

test('does not split text inside one element', () => {
  assert.equal(spaceTags('<p>R$<strong>5</strong> mil</p>'), '<p>R$<strong>5</strong> mil</p>');
});
