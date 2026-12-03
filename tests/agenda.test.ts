import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { addDays, dayParts, splitSessions, timeLabel } from '../site/src/lib/agenda.ts';
import { AnnualEventSchema, EventSchema } from '../site/src/schemas/event.ts';

test('splits sessions into this week and later, dropping the past', () => {
  const events = [
    { id: 'a', sessions: [{ date: '2026-12-01', time: '20:00' }, { date: '2026-12-04', time: '20:00' }] },
    { id: 'b', sessions: [{ date: '2026-12-09', time: '16:00' }] },
    { id: 'c', sessions: [{ date: '2026-12-02', time: '19:00' }] },
  ];
  const { week, later } = splitSessions(events, '2026-12-02');
  assert.deepEqual(week.map((s) => s.event.id + s.date), ['c2026-12-02', 'a2026-12-04']);
  assert.deepEqual(later.map((s) => s.event.id), ['b']);
});

test('date helpers', () => {
  assert.equal(addDays('2026-12-28', 6), '2027-01-03');
  assert.deepEqual(dayParts('2026-12-04'), { day: '04', month: 'dez', weekday: 'sexta' });
  assert.equal(timeLabel('20:00'), '20h');
  assert.equal(timeLabel('19:30'), '19h30');
});

test('event files follow the contract', () => {
  for (const [dir, schema] of [['events', EventSchema], ['events-annual', AnnualEventSchema]] as const) {
    const base = new URL(`../data/${dir}/`, import.meta.url);
    for (const file of readdirSync(base).filter((f) => f.endsWith('.json'))) {
      const r = schema.safeParse(JSON.parse(readFileSync(new URL(file, base), 'utf8')));
      assert.ok(r.success, `${dir}/${file}: ${r.success ? '' : r.error.message}`);
      assert.equal(`${r.data!.slug}.json`, file);
    }
  }
});
