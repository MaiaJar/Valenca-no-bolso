import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PhotoSchema, PhotosSchema } from '../site/src/schemas/photo.ts';

const ok = {
  id: 'praca-xv-coreto', file: 'praca-xv-coreto.jpg', alt: 'Coreto da praça em dia de sol',
  place: 'Praça XV', credit: 'Fulana', license: 'cc-by', sourceUrl: 'https://commons.wikimedia.org/x',
};

test('accepts a licensed photo', () => assert.ok(PhotoSchema.safeParse(ok).success));
test('rejects a photo without license', () => {
  const { license, ...rest } = ok;
  assert.ok(!PhotoSchema.safeParse(rest).success);
});
test('third-party photo needs sourceUrl', () => {
  const { sourceUrl, ...rest } = ok;
  assert.ok(!PhotoSchema.safeParse(rest).success);
  assert.ok(PhotoSchema.safeParse({ ...rest, license: 'own' }).success);
});
test('rejects duplicated ids', () => assert.ok(!PhotosSchema.safeParse([ok, ok]).success));
test('alt text is required', () => assert.ok(!PhotoSchema.safeParse({ ...ok, alt: '' }).success));
