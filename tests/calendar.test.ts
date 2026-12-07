import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemsInMonth, monthWeeks, nextMonths, openPeriod, type CalItem } from '../site/src/lib/calendar.ts';

const item = (id: string, start: string, end: string, extra: Partial<CalItem> = {}): CalItem => ({
  id, title: id, category: 'culture', start, end, openStart: false, openEnd: false, href: '#', ...extra,
});

test('December 2026 starts on Tuesday and has 5 weeks', () => {
  const weeks = monthWeeks(2026, 12, [], '2026-12-02');
  assert.equal(weeks.length, 5);
  assert.equal(weeks[0].days[0].iso, '2026-11-29');
  assert.equal(weeks[0].days[0].inMonth, false);
  assert.equal(weeks[0].days[3].isToday, true);
});

test('a period is split across weeks and marked as continuing', () => {
  const weeks = monthWeeks(2026, 12, [item('insc', '2026-12-04', '2026-12-08')], '2026-12-02');
  const [a] = weeks[0].segments;
  assert.deepEqual([a.colStart, a.colEnd, a.continuesLeft, a.continuesRight], [6, 8, false, true]);
  const [b] = weeks[1].segments;
  assert.deepEqual([b.colStart, b.colEnd, b.continuesLeft, b.continuesRight], [1, 4, true, false]);
});

test('overlapping items get different lanes, free lanes are reused', () => {
  const weeks = monthWeeks(
    2026, 12,
    [item('long', '2026-12-06', '2026-12-12'), item('a', '2026-12-07', '2026-12-07'), item('b', '2026-12-09', '2026-12-09')],
    '2026-12-02',
  );
  const lanes = Object.fromEntries(weeks[1].segments.map((s) => [s.item.id, s.lane]));
  assert.deepEqual(lanes, { long: 0, a: 1, b: 1 });
  assert.equal(weeks[1].lanes, 2);
});

test('open-ended periods run to the edges of the view', () => {
  const p = openPeriod(null, null);
  const weeks = monthWeeks(2026, 12, [item('gc', p.start, p.end, { openStart: true, openEnd: true })], '2026-12-02');
  assert.ok(weeks.every((w) => w.segments.length === 1 && w.segments[0].colStart === 1 && w.segments[0].colEnd === 8));
  assert.equal(itemsInMonth([item('gc', p.start, p.end)], 2027, 3).length, 1);
});

test('next months roll over the year', () => {
  assert.deepEqual(nextMonths('2026-11-15', 3), [
    { year: 2026, month: 11 }, { year: 2026, month: 12 }, { year: 2027, month: 1 },
  ]);
});

test('pop-up lines: one day, a period and open ends', async () => {
  const { periodLines, itemsOnDay, openPeriod: op } = await import('../site/src/lib/calendar.ts');
  assert.deepEqual(periodLines(item('a', '2026-12-18', '2026-12-18')), ['Dia sex, 18/12']);
  assert.deepEqual(periodLines(item('b', '2026-12-04', '2026-12-18')), ['Começa sex, 04/12', 'Termina sex, 18/12']);
  assert.deepEqual(periodLines(item('c', '', '', op('2026-12-01', null))), ['Começa ter, 01/12', 'Fim: sem data divulgada']);
  const all = [item('x', '2026-12-10', '2026-12-20'), item('y', '2026-12-18', '2026-12-18'), item('z', '2026-12-21', '2026-12-21')];
  assert.deepEqual(itemsOnDay(all, '2026-12-18').map((i) => i.id), ['x', 'y']);
  assert.deepEqual(itemsOnDay(all, '2026-12-01'), []);
});
