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

import { readdirSync as listMunicipal, readFileSync as readMunicipal, existsSync } from 'node:fs';
import { MunicipalBusLineSchema } from '../site/src/schemas/bus-municipal.ts';

test('municipal lines follow the contract, are named by slug and have their photo', () => {
  const base = new URL('../data/bus-municipal/', import.meta.url);
  for (const file of listMunicipal(base).filter((f) => f.endsWith('.json'))) {
    const r = MunicipalBusLineSchema.safeParse(JSON.parse(readMunicipal(new URL(file, base), 'utf8')));
    assert.ok(r.success, `bus-municipal/${file}: ${r.success ? '' : r.error.message}`);
    assert.equal(file, `${r.data!.slug}.json`);
    assert.ok(existsSync(new URL(`../site/src/assets/bus/${r.data!.source.photo}`, import.meta.url)), 'photo missing');
  }
});

test('municipal contract rejects times out of order', () => {
  const line = JSON.parse(readMunicipal(new URL('../data/bus-municipal/parapeuna-valenca.json', import.meta.url), 'utf8'));
  line.departures[0].times = ['07:30', '05:30'];
  assert.equal(MunicipalBusLineSchema.safeParse(line).success, false);
});

import { inTwentyFourHours } from '../site/src/lib/bus.ts';

test('afternoon times written in 12h format are shown in 24h, keeping the original', () => {
  assert.deepEqual(inTwentyFourHours(['11:50', '12:50', '02:10', '10:15']), [
    { time: '11:50' }, { time: '12:50' }, { time: '14:10', source: '02:10' }, { time: '22:15', source: '10:15' },
  ]);
  assert.deepEqual(inTwentyFourHours(['11:30', '05:20']), [{ time: '11:30' }, { time: '17:20', source: '05:20' }]);
  assert.deepEqual(inTwentyFourHours(['05:00', '06:00']), [{ time: '05:00' }, { time: '06:00' }]);
});
