import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HealthSchema, HEALTH_GROUPS } from '../site/src/schemas/health.ts';
import { groupAnchor, groupInfo } from '../site/src/lib/health.ts';

test('published file follows the contract and never carries a CPF', () => {
  const text = readFileSync(new URL('../data/health.json', import.meta.url), 'utf8');
  assert.ok(HealthSchema.safeParse(JSON.parse(text)).success);
  assert.ok(!/cpf/i.test(text));
});

test('every group has a title and an anchor', () => {
  for (const g of HEALTH_GROUPS) {
    assert.ok(groupInfo[g].title);
    assert.match(groupAnchor[g], /^[a-z-]+$/);
  }
});
