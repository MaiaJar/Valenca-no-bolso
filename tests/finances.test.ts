import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fromDca, fromRreo } from '../scripts/siconfi.ts';
import { FinanceYearSchema, FinancesSchema } from '../site/src/schemas/finances.ts';

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8')).items;

test('DCA: functions with their subfunctions, largest first, total matches the report', () => {
  const y = fromDca(fixture('siconfi-dca-2025.json'), 'https://example.gov.br/dca');
  assert.equal(y.year, 2025);
  assert.equal(y.functions[0].name, 'Saúde');
  assert.ok(Math.abs(y.total - 394990967.06) < 0.01);
  assert.ok(y.functions.find((f) => f.name === 'Assistência Social')!.subfunctions.some((s) => s.name === 'Demais subfunções'));
  assert.ok(FinanceYearSchema.safeParse(y).success);
});

test('RREO: functions told apart from subfunctions by name', () => {
  const y = fromRreo(fixture('siconfi-rreo-2026-4.json'), 4, 'https://example.gov.br/rreo');
  assert.equal(y.bimester, 4);
  assert.ok(Math.abs(y.total - 326173622.36) < 0.01);
  const saude = y.functions.find((f) => f.name === 'Saúde')!;
  assert.equal(saude.subfunctions[0].name, 'Assistência Hospitalar e Ambulatorial');
  assert.equal(y.functions.find((f) => f.name === 'Administração')!.subfunctions[0].name, 'Administração Geral');
  assert.ok(FinanceYearSchema.safeParse(y).success);
});

test('data/finances.json follows the contract', { skip: !existsSync(new URL('../data/finances.json', import.meta.url)) }, () => {
  const data = JSON.parse(readFileSync(new URL('../data/finances.json', import.meta.url), 'utf8'));
  const r = FinancesSchema.safeParse(data);
  assert.ok(r.success, r.success ? '' : r.error.message);
});

import { money, perPerson, share, change, periodLabel } from '../site/src/lib/finances.ts';

test('money and comparisons read like people talk', () => {
  assert.equal(money(131180684.85), 'R$ 131,2 milhões');
  assert.equal(money(1865500.01), 'R$ 1,9 milhão');
  assert.equal(money(412841.53), 'R$ 413 mil');
  assert.equal(money(9720.97), 'R$ 9.721');
  assert.equal(perPerson(394990967.06, 72264), 'R$ 5.466');
  assert.equal(share(9720.97, 394990967.06), 'menos de 0,1%');
  assert.equal(change(110, 100), '+10%');
  assert.equal(change(1, undefined), null);
  assert.equal(periodLabel({ year: 2026, report: 'RREO', bimester: 4 } as never), '2026, de janeiro a agosto');
});
