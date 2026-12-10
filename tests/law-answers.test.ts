import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answersFor } from '../site/src/lib/law-answers.ts';

const { questions } = JSON.parse(readFileSync(new URL('../data/law-questions.json', import.meta.url), 'utf8'));
const ids = (q: string) => answersFor(q, questions).map((a) => a.id);

test('common questions answer what people type', () => {
  assert.equal(ids('som alto')[0], 'barulho-som-alto');
  assert.equal(ids('cortar árvore')[0], 'cortar-arvore');
  assert.equal(ids('isenção de IPTU')[0], 'iptu-isencao');
  assert.equal(ids('lixo fora do dia')[0], 'lixo-fora-do-dia');
});

test('no ready answer when a word is missing', () => {
  assert.deepEqual(ids('multa de parar onde não pode'), []);
  assert.deepEqual(ids('farmácia'), []);
  assert.deepEqual(ids('de'), []);
});
