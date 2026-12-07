import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { ALL_SHORTCUTS as SHORTCUTS, shortcutsFor } from '../site/src/lib/search-shortcuts.ts';

const first = (q: string) => shortcutsFor(q)[0]?.path;

test('everyday words go to the page that answers them', () => {
  assert.equal(first('polícia'), '/telefones/#emergencia');
  assert.equal(first('bombeiros'), '/telefones/#emergencia');
  assert.equal(first('SAMU'), '/telefones/#emergencia');
  assert.equal(first('posto de saúde'), '/telefones/#saude');
  assert.equal(first('vacina da gripe'), '/telefones/#saude-central');
  assert.equal(first('buraco na rua'), '/telefones/#servicos-cidade');
  assert.equal(first('vagas de emprego'), '/oportunidades/');
  assert.equal(first('Escolas'), '/escolas/');
  assert.equal(first('mapa da cidade'), '/bairros/');
  assert.equal(first('réveillon'), '/fim-de-ano/');
  assert.equal(first('UPA'), '/saude/#urgencia');
  assert.equal(first('faculdade de enfermagem'), '/faculdades/');
  assert.equal(first('ENEM'), '/faculdades/');
  assert.equal(first('pousada'), '/turismo/#hospedagem');
  assert.equal(first('cachoeira'), '/turismo/');
  assert.equal(first('Conservatória serenata'), '/turismo/');
  assert.equal(first('dentista'), '/saude/#sus-dentista');
  assert.equal(first('psicóloga'), '/saude/#sus-saude-mental');
  assert.equal(first('exame de sangue'), '/saude/#exames');
  assert.equal(first('marcar exame'), '/telefones/#saude-central');
  assert.equal(first('posto de saúde'), '/telefones/#saude');
  assert.equal(first('segunda via IPTU'), '/onde-resolver/#prefeitura');
  assert.equal(first('IPTU'), '/pergunte/');
  assert.equal(first('tirar RG'), '/onde-resolver/#identidade');
  assert.equal(first('título de eleitor'), '/onde-resolver/#titulo');
  assert.equal(first('aposentadoria'), '/onde-resolver/#inss');
  assert.equal(first('advogado de graça'), '/onde-resolver/#defensoria');
  assert.equal(first('salário prefeitura'), '/dinheiro/');
  assert.equal(first('carteira de trabalho'), '/onde-resolver/#trabalho');
});

test('no shortcut for words the site does not cover', () => {
  assert.deepEqual(shortcutsFor('pizza'), []);
  assert.deepEqual(shortcutsFor('restaurante'), []);
  assert.deepEqual(shortcutsFor('Água Fria'), []); // a bairro, not a water problem
  assert.equal(first('posto de gasolina'), undefined);
  assert.deepEqual(shortcutsFor(''), []);
});

test('a keyword must start the word, with at most two extra letters', () => {
  assert.equal(first('lixeira'), undefined); // "lixo" is not "lix..."-anything
  assert.equal(first('cursos'), '/oportunidades/');
  assert.equal(first('cursinho'), undefined);
});

test('every shortcut points to a page that exists', () => {
  const pages = new URL('../site/src/pages/', import.meta.url);
  for (const s of SHORTCUTS) {
    const slug = s.path.split('#')[0].replace(/^\/|\/$/g, '');
    const ok = existsSync(new URL(`${slug}.astro`, pages)) || existsSync(new URL(`${slug}/index.astro`, pages));
    assert.ok(ok, `${s.path} has no page`);
  }
  assert.ok(readdirSync(pages).length > 0);
});
