import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newsData, windowStart } from '../site/src/lib/news.ts';
import { parseAdds } from '../scripts/added-dates.ts';

test('first-commit dates: the oldest add of a path wins', () => {
  const log = '@2026-12-05\n\ndata/events/a.json\n@2026-12-01\n\ndata/events/a.json\ndata/boletim/2171.json\n';
  assert.deepEqual(parseAdds(log), { 'data/events/a.json': '2026-12-01', 'data/boletim/2171.json': '2026-12-01' });
});

test('news keeps only dated files, and only events still to happen', () => {
  const added = { 'data/events/a.json': '2026-12-05', 'data/events/b.json': '2026-12-05', 'data/boletim/2171.json': '2026-12-04', 'data/laws/lei-1-2026.json': '2026-12-03' };
  const data = newsData(
    added,
    {
      events: [
        { slug: 'a', title: 'A', sessions: [{ date: '2026-12-10' }] },
        { slug: 'b', title: 'B', sessions: [{ date: '2026-12-01' }] },
        { slug: 'c', title: 'C', sessions: [{ date: '2026-12-20' }] },
      ],
      opportunities: [],
      editions: [{ edition: 2171 }, { edition: 2170 }],
      lawFiles: ['data/laws/lei-1-2026.json'],
    },
    '2026-12-06',
  );
  assert.deepEqual(data.agenda, [{ date: '2026-12-05', title: 'A', slug: 'a' }]);
  assert.deepEqual(data.boletim, [{ date: '2026-12-04', edition: 2171 }]);
  assert.equal(data.laws.length, 1);
  assert.equal(windowStart('2026-12-06'), '2026-11-30');
});

test('open purchases count from the day proposals started', () => {
  const data = newsData({}, { events: [], opportunities: [], editions: [], lawFiles: [], tenders: [
    { opens: '2026-12-04T08:00', closes: '2026-12-17T10:00', object: 'Aquisição de veículo sedã, zero quilômetro', buyer: 'Câmara Municipal de Valença' },
    { opens: null, closes: '2026-12-17T10:00', object: 'X', buyer: 'Y' },
  ] }, '2026-12-06');
  assert.deepEqual(data.tenders, [{ date: '2026-12-04', closes: '2026-12-17T10:00', title: 'Aquisição de veículo sedã (Câmara Municipal de Valença)' }]);
});
