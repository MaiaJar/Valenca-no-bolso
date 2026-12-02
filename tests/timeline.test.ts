import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { timelineStates } from '../site/src/lib/timeline.ts';
import { OpportunitySchema } from '../site/src/schemas/opportunity.ts';

const step = (start: string | null, end?: string) => ({ title: 't', start, end, sourceId: 'x', dateNote: start ? undefined : 'sem data' });

test('marks done, now and upcoming', () => {
  const s = [step('2026-11-22'), step('2026-12-01', '2026-12-03'), step('2026-12-09'), step(null)];
  assert.deepEqual(timelineStates(s, '2026-12-02'), ['done', 'now', 'upcoming', 'undated']);
});

test('highlights the next step when nothing is happening today', () => {
  const s = [step('2026-11-23'), step('2026-11-24', '2026-11-25'), step('2026-12-09'), step('2026-12-10')];
  assert.deepEqual(timelineStates(s, '2026-12-02'), ['done', 'done', 'next', 'upcoming']);
});

test('a period is "now" on its last day', () => {
  assert.deepEqual(timelineStates([step('2026-12-16', '2026-12-18')], '2026-12-18'), ['now']);
});

const base = JSON.parse(
  await readFile(new URL('../data/opportunities/gamecraft-valenca-2026.json', import.meta.url), 'utf8'),
);

test('contract rejects a timeline out of order', () => {
  const d = structuredClone(base);
  d.timeline = [step('2026-12-09'), step('2026-11-22')].map((t) => ({ ...t, sourceId: 'edital' }));
  assert.ok(!OpportunitySchema.safeParse(d).success);
});

test('contract rejects an undated step without dateNote', () => {
  const d = structuredClone(base);
  d.timeline = [{ title: 'Resultado final', start: null, sourceId: 'edital' }];
  assert.ok(!OpportunitySchema.safeParse(d).success);
});

test('contract rejects end before start', () => {
  const d = structuredClone(base);
  d.timeline = [{ title: 'Recurso', start: '2026-12-11', end: '2026-12-10', sourceId: 'edital' }];
  assert.ok(!OpportunitySchema.safeParse(d).success);
});

test('eligibility is optional', () => {
  const d = structuredClone(base);
  delete d.eligibility;
  assert.ok(OpportunitySchema.safeParse(d).success);
});
