import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { byDistrict, cleanObject, contractUrl, totalOf } from '../scripts/pncp.ts';
import { DistrictContractsSchema } from '../site/src/schemas/district-contracts.ts';

const rows = JSON.parse(readFileSync(new URL('fixtures/pncp-contratos.json', import.meta.url), 'utf8')).data;

test('contracts grouped by the district their text names', () => {
  const groups = byDistrict(rows);
  const barao = groups.find((g) => g.id === 'barao-de-juparana')!;
  assert.equal(barao.contracts.length, 1);
  assert.equal(barao.total, 516000);
  const parapeuna = groups.find((g) => g.id === 'parapeuna')!;
  assert.ok(parapeuna.contracts.some((c) => c.value === 325000));
  assert.match(contractUrl(rows[0]), /^https:\/\/pncp\.gov\.br\/app\/contratos\/29076130000190\/\d{4}\/\d+$/);
  assert.ok(totalOf([...rows, ...rows]).count === totalOf(rows).count); // duplicates counted once
});

test('no supplier names or documents are kept', () => {
  assert.equal(
    cleanObject('Contratação de empresa para atividades artísticas, denominada 54.387.560 FULANA DE TAL - CNPJ nº 54.387.560/0001-70'),
    'Contratação de empresa para atividades artísticas',
  );
  assert.equal(cleanObject('Oficina ?Orquestra Harmônicos? de\nConservatória'), 'Oficina "Orquestra Harmônicos" de Conservatória');
  for (const g of byDistrict(rows)) for (const c of g.contracts) assert.doesNotMatch(c.object, /CNPJ|CPF|denominad/i);
});

test('data/district-contracts.json follows the contract', { skip: !existsSync(new URL('../data/district-contracts.json', import.meta.url)) }, () => {
  const r = DistrictContractsSchema.safeParse(JSON.parse(readFileSync(new URL('../data/district-contracts.json', import.meta.url), 'utf8')));
  assert.ok(r.success, r.success ? '' : r.error.message);
});
