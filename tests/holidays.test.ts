import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HolidaysSchema } from '../site/src/schemas/holidays.ts';
import { easter, holidayOn, holidaysOf } from '../site/src/lib/holidays.ts';
import { nextDepartures, type Trip } from '../site/src/lib/bus-next.ts';

const data = HolidaysSchema.parse(JSON.parse(readFileSync(new URL('../data/holidays.json', import.meta.url), 'utf8')));

test('Easter for known years', () => {
  assert.equal(easter(2026), '2026-04-05');
  assert.equal(easter(2027), '2027-03-28');
  assert.equal(easter(2025), '2025-04-20');
  assert.equal(easter(2028), '2028-04-16');
});

test('2026 matches the official calendars', () => {
  const dates = Object.fromEntries(holidaysOf(data, 2026).map((h) => [h.name, h.date]));
  assert.equal(dates['Terça-feira de Carnaval'], '2026-02-17');
  assert.equal(dates['Paixão de Cristo'], '2026-04-03');
  assert.equal(dates['Corpus Christi'], '2026-06-04');
  assert.equal(dates['Nossa Senhora da Glória, padroeira de Valença'], '2026-08-15');
  assert.equal(holidaysOf(data, 2026).length, 14);
});

test('2027 moving dates', () => {
  const dates = Object.fromEntries(holidaysOf(data, 2027).map((h) => [h.name, h.date]));
  assert.equal(dates['Terça-feira de Carnaval'], '2027-02-09');
  assert.equal(dates['Paixão de Cristo'], '2027-03-26');
  assert.equal(dates['Corpus Christi'], '2027-05-27');
  assert.equal(holidayOn(data, '2027-12-25')?.name, 'Natal');
  assert.equal(holidayOn(data, '2027-12-26'), undefined);
});

test('on a holiday the bus panel uses the holiday column', () => {
  const trips: Trip[] = [
    { number: 'A', to: 'X', from: 'Valença', days: '11111000', times: ['08:00'], anchor: 'a' },
    { number: 'B', to: 'Y', from: 'Valença', days: '00000001', times: ['09:00'], anchor: 'b' },
  ];
  // 2026-12-25 is a Friday.
  assert.deepEqual(nextDepartures(trips, 'Valença', '2026-12-25', '07:00').map((d) => d.number), ['A']);
  assert.deepEqual(nextDepartures(trips, 'Valença', '2026-12-25', '07:00', 6, new Set(['2026-12-25'])).map((d) => d.number), ['B']);
});
