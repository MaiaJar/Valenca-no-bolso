import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeSlug, unitPlace, unitsFor } from '../site/src/lib/neighbourhood.ts';

test('slugs for place names', () => {
  assert.equal(placeSlug("Monte D'Ouro"), 'monte-douro');
  assert.equal(placeSlug('Av. Geraldo de L. Bastos'), 'av-geraldo-de-l-bastos');
  assert.equal(placeSlug('Barão de Juparanã'), 'barao-de-juparana');
});

test('health units match only by the exact place name', () => {
  const units = [{ name: 'ESF Cambota' }, { name: 'EAP Passagem' }, { name: 'ESF Parque Pentagna' }, { name: 'ESF Pentagna' }, { name: 'Casa de Saúde da Mulher' }];
  assert.deepEqual(unitsFor('Cambota', units).map((u) => u.name), ['ESF Cambota']);
  assert.deepEqual(unitsFor('Pentagna', units).map((u) => u.name), ['ESF Pentagna']);
  assert.deepEqual(unitsFor('Centro', units), []);
  assert.equal(unitPlace('Subunidade Carambita'), 'Carambita');
});
