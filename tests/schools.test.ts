import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SchoolsSchema } from '../site/src/schemas/schools.ts';
import { stageLabel, telHref } from '../site/src/lib/schools.ts';

test('phone link', () => {
  assert.equal(telHref('(24) 2453-1234'), 'tel:+552424531234');
  assert.equal(telHref('(24) 99999-8888'), 'tel:+5524999998888');
});

test('every stage has a label', () => {
  assert.equal(Object.keys(stageLabel).length, 8);
});

test('published file follows the contract', { skip: !existsSync(new URL('../data/schools.json', import.meta.url)) }, () => {
  const raw = JSON.parse(readFileSync(new URL('../data/schools.json', import.meta.url), 'utf8'));
  assert.ok(SchoolsSchema.safeParse(raw).success);
});

test('the seat district gets a clear name', async () => {
  const { placeOf, SEDE } = await import('../site/src/lib/schools.ts');
  assert.equal(placeOf({ district: 'Valenca' }), SEDE);
  assert.equal(placeOf({}), SEDE);
  assert.equal(placeOf({ district: 'Conservatoria' }), 'Conservatoria');
});
