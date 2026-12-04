import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WasteCollectionSchema } from '../site/src/schemas/waste.ts';
import { byPlace, fold } from '../site/src/lib/waste.ts';

const data = JSON.parse(readFileSync(new URL('../data/waste-collection.json', import.meta.url), 'utf8'));

test('waste collection follows the contract', () => {
  const r = WasteCollectionSchema.safeParse(data);
  assert.ok(r.success, r.success ? '' : r.error.message);
});

test('a place lists every day and shift, in week order', () => {
  const tanguara = byPlace(data).find((p) => p.place === 'Rua Tanguara')!;
  assert.deepEqual(tanguara.days.map((d) => d.day), ['segunda', 'terca', 'quarta', 'sexta', 'domingo']);
  assert.deepEqual(tanguara.days[0].shifts, ['noite']);
  assert.equal(fold('Conservatória'), 'conservatoria');
});
