import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { BoletimEditionSchema } from '../site/src/schemas/boletim.ts';

const valid = {
  schemaVersion: 1,
  edition: 2171,
  date: '2026-10-29',
  url: 'https://gestor.valenca.rj.gov.br/uploads/files/valenca/BO_2171.pdf',
  otherUrls: [],
  pages: 5,
  readAt: '2026-12-03',
  acts: [
    { id: '2171-001', page: 5, kind: 'law', title: 'LEI N.º 4.070/2026', section: 'LEIS', subject: 'Institui a Irmandade.' },
    { id: '2171-002', page: 3, kind: 'procurement', title: 'EXTRATO DE DISPENSA ELETRÔNICA', amountBRL: 2142 },
  ],
};

test('a pipeline edition passes the contract', () => {
  assert.ok(BoletimEditionSchema.safeParse(valid).success);
});

test('contract blocks CPFs, pages beyond the PDF and PDFs from other hosts', () => {
  const withCpf = structuredClone(valid);
  withCpf.acts[0].subject = 'Nomeia 123.456.789-09';
  const pageTooFar = structuredClone(valid);
  pageTooFar.acts[0].page = 9;
  const otherHost = { ...valid, url: 'https://example.com/BO_2171.pdf' };
  for (const bad of [withCpf, pageTooFar, otherHost]) {
    assert.equal(BoletimEditionSchema.safeParse(bad).success, false);
  }
});

test('long reference numbers are not mistaken for a CPF', () => {
  const ok = structuredClone(valid);
  ok.acts[0].subject = 'Conforme a proposta 36000710529202500.';
  assert.ok(BoletimEditionSchema.safeParse(ok).success);
});

test('Boletim files follow the contract and are named after the edition', () => {
  const base = new URL('../data/boletim/', import.meta.url);
  for (const file of readdirSync(base).filter((f) => f.endsWith('.json'))) {
    const r = BoletimEditionSchema.safeParse(JSON.parse(readFileSync(new URL(file, base), 'utf8')));
    assert.ok(r.success, `boletim/${file}: ${r.success ? '' : r.error.message}`);
    assert.equal(file, `${r.data!.edition}.json`);
  }
});

import { groupActs, latest, pdfPage, readable } from '../site/src/lib/boletim.ts';

test('readable turns all-caps subjects into sentence case and keeps names', () => {
  assert.equal(
    readable('AQUISIÇÃO DE VEÍCULO PARA O DISTRITO DE CONSERVATÓRIA, VALENÇA/RJ.'),
    'Aquisição de veículo para o distrito de Conservatória, Valença/RJ.',
  );
  assert.equal(readable('CARGOS DE PROFESSOR III E PROFESSOR IV'), 'Cargos de professor III e professor IV');
  assert.equal(readable('Dispõe sobre a Rua Alberto Leite.'), 'Dispõe sobre a Rua Alberto Leite.');
});

test('groups, latest and page links', () => {
  const ed = (edition: number, acts: unknown[]) => ({ ...valid, edition, acts }) as never;
  const a = { id: '1-001', page: 2, kind: 'law', title: 'LEI 1' };
  const b = { id: '2-001', page: 3, kind: 'law', title: 'LEI 2' };
  const c = { id: '2-002', page: 3, kind: 'ordinance', title: 'PORTARIA 9' };
  assert.deepEqual(groupActs([a, c] as never).map((g) => g.id), ['normas', 'pessoas']);
  assert.deepEqual(latest([ed(1, [a]), ed(2, [b, c])], ['law'], 5).map((x) => x.act.title), ['LEI 2', 'LEI 1']);
  assert.equal(pdfPage(valid.url, 4), `${valid.url}#page=4`);
});

import { actsMatching } from '../site/src/lib/boletim.ts';

test('acts are matched to an opportunity ignoring case and accents', () => {
  const ed = { ...valid, acts: [
    { id: '2171-001', page: 5, kind: 'selection', title: 'CONCURSO PÚBLICO PARA CARGOS DE PROFESSOR III E PROFESSOR IV, EDITAL Nº 002' },
    { id: '2171-002', page: 3, kind: 'law', title: 'LEI N.º 4.070/2026' },
  ] } as never;
  assert.deepEqual(actsMatching([ed], ['professor iii e professor iv']).map((x) => x.act.id), ['2171-001']);
});

import { lawNumber, laws } from '../site/src/lib/boletim.ts';

test('law numbers are read in every spelling the Boletim uses', () => {
  assert.equal(lawNumber('LEI N.º 4.070/2026'), '4.070/2026');
  assert.equal(lawNumber('LEI N 0 3.991/2026'), '3.991/2026');
  assert.equal(lawNumber('LEI Nº 4070/2026'), '4.070/2026');
});

test('a law published twice appears once, newest number first', () => {
  const ed = (edition: number, acts: unknown[]) => ({ ...valid, edition, acts }) as never;
  const a = { id: '1-001', page: 2, kind: 'law', title: 'LEI N.º 4.033/2026' };
  const b = { id: '2-001', page: 3, kind: 'law', title: 'LEI N.º 4.070/2026' };
  const again = { id: '3-001', page: 1, kind: 'law', title: 'LEI Nº 4.033/2026', summary: 'Cria o programa.', topic: 'meio-ambiente' };
  const out = laws([ed(1, [a]), ed(2, [b]), ed(3, [again])]);
  assert.deepEqual(out.map((l) => l.number), ['4.070/2026', '4.033/2026']);
  assert.equal(out[1].act.summary, 'Cria o programa.');
  assert.equal(out[1].alsoIn.length, 1);
});

import { editionMonths, presentGroups } from '../site/src/lib/boletim.ts';

test('months with editions, newest first, and the kinds that appear', () => {
  const eds = [{ date: '2026-07-03' }, { date: '2026-10-29' }, { date: '2026-07-20' }];
  assert.deepEqual(editionMonths(eds), [
    { value: '2026-10', label: 'outubro de 2026', editions: 1 },
    { value: '2026-07', label: 'julho de 2026', editions: 2 },
  ]);
  const acts = [
    { id: '1-001', page: 1, kind: 'decree', title: 'DECRETO' },
    { id: '1-002', page: 1, kind: 'contract', title: 'EXTRATO' },
    { id: '1-003', page: 1, kind: 'law', title: 'LEI' },
  ];
  assert.deepEqual(presentGroups([{ acts }] as never), [
    { id: 'normas', title: 'Leis, decretos e resoluções', count: 2 },
    { id: 'gastos', title: 'Compras, contratos e convênios', count: 1 },
  ]);
});
