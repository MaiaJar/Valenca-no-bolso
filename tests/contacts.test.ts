import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ContactsSchema } from '../site/src/schemas/contacts.ts';

const data = JSON.parse(readFileSync(new URL('../data/contacts.json', import.meta.url), 'utf8'));

test('contacts follow the contract', () => {
  const r = ContactsSchema.safeParse(data);
  assert.ok(r.success, r.success ? '' : r.error.message);
});

test('contract rejects unknown sources, bad phone formats and entries with no contact', () => {
  const bad = structuredClone(data);
  bad.groups[0].sourceId = 'nope';
  bad.groups[1].entries[0].phones = [{ number: '3524-0050' }];
  bad.groups[2].entries.push({ name: 'Sem nada' });
  const r = ContactsSchema.safeParse(bad);
  assert.equal(r.success, false);
  assert.equal(r.success ? 0 : r.error.issues.length, 3);
});
