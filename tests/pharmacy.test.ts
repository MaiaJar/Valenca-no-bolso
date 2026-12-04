import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PharmacyDutySchema } from '../site/src/schemas/pharmacy-duty.ts';
import { dutyOn, pharmacyName, datesFrom } from '../site/src/lib/pharmacy.ts';

const data = PharmacyDutySchema.parse(JSON.parse(readFileSync(new URL('../data/pharmacy-duty.json', import.meta.url), 'utf8')));

test('every day of the period has a duty, except the one the source left out', () => {
  const missing: string[] = [];
  for (let d = new Date(`${data.period.from}T12:00:00Z`); d <= new Date(`${data.period.to}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);
    if (dutyOn(data, date).kind === 'none') missing.push(date);
  }
  assert.deepEqual(missing, ['2026-08-13']);
});

test('weekday nights, Sundays and holidays', () => {
  const fri = dutyOn(data, '2026-12-04');
  assert.equal(fri.kind, 'night');
  assert.equal(pharmacyName(data, fri.night[0]), 'Ultrapopular (Rua Padre Luna)');
  const christmas = dutyOn(data, '2026-12-25');
  assert.equal(christmas.kind, 'sunday');
  assert.deepEqual(christmas.night, ['droga-mais-nilo']);
  assert.equal(christmas.day.length, 3);
  assert.equal(dutyOn(data, '2027-01-01').kind, 'outside');
  assert.equal(datesFrom(data, '2026-12-30').length, 2);
});
