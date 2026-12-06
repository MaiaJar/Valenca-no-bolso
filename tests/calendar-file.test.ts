import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeText, fold, googleCalendarUrl, icsFile, itemFile, sessionItem, stepItem, valencaToUtc } from '../site/src/lib/calendar-file.ts';

const event = {
  slug: 'a-magica-do-riso',
  title: 'A Mágica do Riso',
  summary: 'Espetáculo de mágica e humor.',
  venue: { name: 'Teatro Sesc Rosinha de Valença', address: 'Av. Professora Silvina Borges Graciosa, 44, Belo Horizonte' },
  source: { url: 'https://cultura.sescrio.org.br/programacao/a-magica-do-riso' },
  verifiedAt: '2026-12-02',
};

test('Valença time is three hours behind UTC', () => {
  assert.equal(valencaToUtc('2026-12-12', '16:00'), '20261212T190000Z');
  assert.equal(valencaToUtc('2026-12-31', '22:30'), '20270101T013000Z');
});

test('text is escaped and long lines are folded without breaking accents', () => {
  assert.equal(escapeText('a, b; c\nd'), 'a\\, b\\; c\\nd');
  const long = 'DESCRIPTION:' + 'ção '.repeat(40);
  const folded = fold(long);
  for (const line of folded.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), long);
});

test('a session becomes a timed event with a reminder', () => {
  const ics = icsFile([sessionItem(event, { date: '2026-12-12', time: '16:00' })]);
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261212T190000Z\r\n/);
  assert.match(ics, /UID:agenda-a-magica-do-riso-20261212-1600@valenca-no-bolso/);
  assert.match(ics, /LOCATION:Teatro Sesc Rosinha de Valença\\, Av\./);
  assert.match(ics, /TRIGGER:-PT2H/);
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(itemFile(event.slug, '2026-12-12', '16:00'), 'a-magica-do-riso-20261212-1600.ics');
});

test('a step with an end date is an all-day event up to the day after', () => {
  const o = { slug: 'concurso', title: 'Concurso', verifiedAt: '2026-12-01' };
  const item = stepItem(o, { title: 'Envio dos títulos', start: '2026-12-16', end: '2026-12-18' }, 6, 'https://x/')!;
  const ics = icsFile([item]);
  assert.match(ics, /DTSTART;VALUE=DATE:20261216\r\nDTEND;VALUE=DATE:20261219/);
  assert.match(ics, /SUMMARY:Concurso: Envio dos títulos/);
  assert.equal(stepItem(o, { title: 'Posse', start: null }, 7, 'https://x/'), null);
  const google = new URL(googleCalendarUrl(item));
  assert.equal(google.searchParams.get('dates'), '20261216/20261219');
  assert.equal(google.searchParams.get('text'), 'Concurso: Envio dos títulos');
});

test('Google link for a timed session uses Valença time', () => {
  const google = new URL(googleCalendarUrl(sessionItem(event, { date: '2026-12-12', time: '16:00' })));
  assert.equal(google.searchParams.get('dates'), '20261212T160000/20261212T160000');
  assert.equal(google.searchParams.get('ctz'), 'America/Sao_Paulo');
});

import { tenderFile, tenderItem } from '../site/src/lib/calendar-file.ts';

test('a purchase deadline with a reminder the day before', () => {
  const t = { id: '29076130000190-1-000388/2026', buyer: 'Prefeitura de Valença', object: 'Manutenção da frota municipal', closes: '2026-12-10T13:00', pncpUrl: 'https://pncp.gov.br/app/editais/29076130000190/2026/388' };
  assert.equal(tenderFile(t.id), '29076130000190-1-000388-2026');
  const ics = icsFile([tenderItem(t, '2026-12-06')]).replace(/\r\n /g, '');
  assert.match(ics, /DTSTART:20261210T160000Z/);
  assert.match(ics, /TRIGGER:-P1D/);
  assert.match(ics, /SUMMARY:Prazo de proposta: Manutenção da frota municipal \(Prefeitura de Valença\)/);
});
