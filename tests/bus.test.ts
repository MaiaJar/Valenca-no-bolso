import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { daysLabel, outOfOrder } from '../site/src/lib/bus.ts';
import { BusLineSchema } from '../site/src/schemas/bus.ts';

test('days label', () => {
  assert.equal(daysLabel('11111111'), 'Todos os dias, inclusive feriados');
  assert.equal(daysLabel('11111110'), 'Todos os dias, exceto feriados');
  assert.equal(daysLabel('11111000'), 'Segunda a sexta');
  assert.equal(daysLabel('11111100'), 'Segunda a sábado');
  assert.equal(daysLabel('00000011'), 'Domingo e feriados');
  assert.equal(daysLabel('01000100'), 'Terça e sábado');
  assert.equal(daysLabel('00001010'), 'Sexta e domingo');
});

test('flags times that break the order (afternoon written without 24h)', () => {
  const times = ['11:50', '12:50', '02:10', '03:10', '13:00'];
  assert.deepEqual([...outOfOrder(times)], [2, 3]);
  assert.equal(outOfOrder(['05:00', '06:00']).size, 0);
});

test('every bus line file follows the contract', () => {
  const dir = new URL('../data/bus/', import.meta.url);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const result = BusLineSchema.safeParse(JSON.parse(readFileSync(new URL(file, dir), 'utf8')));
    assert.ok(result.success, `${file}: ${result.success ? '' : result.error.message}`);
    assert.equal(`${result.data!.id}.json`, file);
  }
});
