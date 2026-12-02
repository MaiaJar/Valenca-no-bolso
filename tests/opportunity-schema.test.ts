/** Contract tests: the rules we rely on must reject bad data. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { OpportunitySchema } from '../site/src/schemas/opportunity.ts';

const base = JSON.parse(
  await readFile(new URL('../data/opportunities/gamecraft-valenca-2026.json', import.meta.url), 'utf8'),
);
const clone = () => structuredClone(base);
const fails = (data: unknown) => !OpportunitySchema.safeParse(data).success;

test('the GameCraft file is valid', () => {
  assert.ok(OpportunitySchema.safeParse(base).success);
});

test('rejects a sourceId that is not listed in sources', () => {
  const d = clone();
  d.steps[0].sourceId = 'nao-existe';
  assert.ok(fails(d));
});

test('rejects verifiedAt in the future', () => {
  const d = clone();
  d.verifiedAt = '2999-01-01';
  assert.ok(fails(d));
});

test('rejects http (non https) links', () => {
  const d = clone();
  d.registration.url = 'http://example.com';
  assert.ok(fails(d));
});

test('requires closesNote when there is no closing date', () => {
  const d = clone();
  delete d.registration.closesNote;
  assert.ok(fails(d));
});

test('requires a note for sources without url', () => {
  const d = clone();
  delete d.sources[2].url;
  delete d.sources[2].note;
  assert.ok(fails(d));
});

test('rejects non kebab-case slugs', () => {
  const d = clone();
  d.slug = 'GameCraft_2026';
  assert.ok(fails(d));
});

test('rejects a highlight that cites an unknown source', () => {
  const d = clone();
  d.highlights[0].sourceIds = ['post-prefeitura', 'inventada'];
  assert.ok(fails(d));
});
