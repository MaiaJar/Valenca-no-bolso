import { test } from 'node:test';
import assert from 'node:assert/strict';
import { effectiveStatus } from '../site/src/lib/status.ts';
import { todayInValenca } from '../site/src/lib/dates.ts';

const reg = (opensAt: string | null, closesAt: string | null) => ({
  url: 'https://example.org', channel: 'online' as const, opensAt, closesAt, sourceId: 'x',
});

test('closes after the deadline', () => {
  assert.equal(effectiveStatus({ status: 'open', registration: reg(null, '2026-12-01') }, '2026-12-02'), 'closed');
});
test('still open on the last day', () => {
  assert.equal(effectiveStatus({ status: 'open', registration: reg(null, '2026-12-02') }, '2026-12-02'), 'open');
});
test('upcoming before the opening day, open on it', () => {
  const o = { status: 'upcoming' as const, registration: reg('2026-12-10', null) };
  assert.equal(effectiveStatus(o, '2026-12-09'), 'upcoming');
  assert.equal(effectiveStatus(o, '2026-12-10'), 'open');
});
test('manual "closed" wins over dates (places ran out)', () => {
  assert.equal(effectiveStatus({ status: 'closed', registration: reg(null, '2027-01-01') }, '2026-12-02'), 'closed');
});
test('open-ended registration stays open', () => {
  assert.equal(effectiveStatus({ status: 'open', registration: reg(null, null) }, '2030-01-01'), 'open');
});
test('"today" uses Valença time, not UTC', () => {
  // 02:00 UTC on Dec 3 is still 23:00 on Dec 2 in Brasília.
  assert.equal(todayInValenca(new Date('2026-12-03T02:00:00Z')), '2026-12-02');
});
