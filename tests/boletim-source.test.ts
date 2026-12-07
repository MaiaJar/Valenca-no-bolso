import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BoletimSourceSchema } from '../site/src/schemas/boletim-source.ts';
import { daysBetween, QUIET_DAYS } from '../site/src/lib/boletim.ts';

test('published file follows the contract', () => {
  const raw = JSON.parse(readFileSync(new URL('../data/boletim-source.json', import.meta.url), 'utf8'));
  assert.ok(BoletimSourceSchema.safeParse(raw).success);
});

test('rejects http and bad dates', () => {
  const good = {
    schemaVersion: 1,
    listUrl: 'https://valenca.rj.gov.br/page/x',
    latest: { edition: 2171, date: '2026-10-29', url: 'https://gestor.valenca.rj.gov.br/a.pdf' },
    checkedAt: '2026-12-07',
  };
  assert.ok(BoletimSourceSchema.safeParse(good).success);
  assert.ok(!BoletimSourceSchema.safeParse({ ...good, listUrl: 'http://valenca.rj.gov.br/page/x' }).success);
  assert.ok(!BoletimSourceSchema.safeParse({ ...good, checkedAt: '07/12/2026' }).success);
});

test('counts calendar days, across months and the DST-free Brasília year', () => {
  assert.equal(daysBetween('2026-10-29', '2026-12-07'), 39);
  assert.equal(daysBetween('2026-12-07', '2026-12-07'), 0);
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.ok(daysBetween('2026-11-20', '2026-12-07') > QUIET_DAYS);
});
