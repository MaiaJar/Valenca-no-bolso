import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TourismSchema } from '../site/src/schemas/tourism.ts';
import { contactPhone, districtSlug, instagramUrl, siteUrl } from '../site/src/lib/tourism.ts';

test('published file follows the contract', () => {
  const raw = JSON.parse(readFileSync(new URL('../data/tourism.json', import.meta.url), 'utf8'));
  assert.ok(TourismSchema.safeParse(raw).success);
});

test('phones from the Prefeitura page', () => {
  assert.deepEqual(contactPhone('(24) 2453-4248'), { label: '(24) 2453-4248', href: 'tel:+552424534248', whatsapp: false });
  assert.deepEqual(contactPhone('(21) 98817-0747 (whatsapp)'), { label: '(21) 98817-0747', href: 'tel:+5521988170747', whatsapp: true });
  assert.equal(contactPhone('5524981335085 (whatsapp)')?.label, '(24) 98133-5085');
  assert.equal(contactPhone('2198053-6554')?.label, '(21) 98053-6554');
  assert.equal(contactPhone('sem telefone'), null);
});

test('links and slugs', () => {
  assert.equal(instagramUrl('@serra_concordia'), 'https://www.instagram.com/serra_concordia/');
  assert.equal(instagramUrl('não é um perfil'), null);
  assert.equal(siteUrl('www.duvallequeijos.com.br'), 'https://www.duvallequeijos.com.br');
  assert.equal(districtSlug('Valença (sede)'), 'valenca');
  assert.equal(districtSlug('Barão de Juparanã'), 'barao-de-juparana');
});
