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

test('Boletim files follow the contract and are named after the edition', () => {
  const base = new URL('../data/boletim/', import.meta.url);
  for (const file of readdirSync(base).filter((f) => f.endsWith('.json'))) {
    const r = BoletimEditionSchema.safeParse(JSON.parse(readFileSync(new URL(file, base), 'utf8')));
    assert.ok(r.success, `boletim/${file}: ${r.success ? '' : r.error.message}`);
    assert.equal(file, `${r.data!.edition}.json`);
  }
});
