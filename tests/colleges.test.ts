import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CollegesSchema } from '../site/src/schemas/colleges.ts';

test('published file follows the contract', () => {
  const raw = JSON.parse(readFileSync(new URL('../data/colleges.json', import.meta.url), 'utf8'));
  const result = CollegesSchema.safeParse(raw);
  assert.ok(result.success, result.success ? '' : JSON.stringify(result.error.issues.slice(0, 3)));
});
