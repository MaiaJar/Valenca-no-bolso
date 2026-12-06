import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destination, nextDepartures, weekdayIndex, type Trip } from '../site/src/lib/bus-next.ts';

const trips: Trip[] = [
  { number: 'P125', to: 'Rio das Flores', from: 'Valença', days: '11111111', times: ['06:00', '17:00', '18:00'], anchor: 'linha-1' },
  { number: 'P451', to: 'Barra do Piraí', from: 'Valença', days: '11111000', times: ['17:30', '19:00'], anchor: 'linha-2' },
  { number: 'P451', to: 'Valença', from: 'Barra do Piraí', days: '11111111', times: ['17:10'], anchor: 'linha-2' },
];

test('destination is the other end of the line name', () => {
  assert.equal(destination('Rio das Flores - Valença', 'Valença'), 'Rio das Flores');
  assert.equal(destination('Parapeúna x Valença', 'Parapeúna'), 'Valença');
  assert.equal(destination('Valença - Rio de Janeiro', 'Conservatória'), 'Valença - Rio de Janeiro');
});

test('weekday index starts on Monday', () => {
  assert.equal(weekdayIndex('2026-12-07'), 0); // Monday
  assert.equal(weekdayIndex('2026-12-06'), 6); // Sunday
});

test('next departures from a place, soonest first, only on the days the line runs', () => {
  const monday = nextDepartures(trips, 'Valença', '2026-12-07', '16:50');
  assert.deepEqual(monday.map((d) => `${d.time} ${d.to} ${d.inMinutes}`), ['17:00 Rio das Flores 10', '17:30 Barra do Piraí 40', '18:00 Rio das Flores 70', '19:00 Barra do Piraí 130']);
  const sunday = nextDepartures(trips, 'Valença', '2026-12-06', '16:50');
  assert.deepEqual(sunday.map((d) => d.time), ['17:00', '18:00']);
  assert.deepEqual(nextDepartures(trips, 'Valença', '2026-12-07', '19:01'), []);
});
