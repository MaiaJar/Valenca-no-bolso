import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyDays, seasonWindow, seasonYear } from '../site/src/lib/year-end.ts';

test('January still belongs to the season that started in December', () => {
  assert.equal(seasonYear('2026-12-07'), 2026);
  assert.equal(seasonYear('2027-01-03'), 2026);
  assert.equal(seasonYear('2027-07-01'), 2027);
});

test('key days cross the year', () => {
  assert.deepEqual(keyDays(2026).map((d) => d.date), ['2026-12-24', '2026-12-25', '2026-12-31', '2027-01-01']);
  assert.deepEqual(seasonWindow(2026), { from: '2026-12-15', to: '2027-01-06' });
});
