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

import { buildTrips, departurePoint } from '../site/src/lib/bus-next.ts';

test('trips from intercity and municipal lines, and departure points by place name', () => {
  const trips = buildTrips(
    [{ id: '1', number: 'P430', name: 'Barra do Piraí - Conservatória', departures: [{ from: 'Conservatória', days: '11111000', times: ['05:00', '01:30'] }] }],
    [{ slug: 'parapeuna', name: 'Parapeúna x Valença', departures: [{ from: 'Parapeúna', days: '11111110', times: ['06:00'] }], officialCheck: { status: 'pending' } }],
  );
  assert.deepEqual(trips.map((t) => [t.number, t.from, t.to, t.anchor, t.times.join(), Boolean(t.pending)]), [
    ['P430', 'Conservatória', 'Barra do Piraí', 'linha-1', '05:00,13:30', false],
    ['municipal', 'Parapeúna', 'Valença', 'linha-parapeuna', '06:00', true],
  ]);
  assert.equal(departurePoint(trips, 'CONSERVATORIA'), 'Conservatória');
  assert.equal(departurePoint(trips, 'Cambota'), null);
});
