import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valencaAlerts } from '../scripts/inmet.ts';

const base = {
  descricao: 'Tempestade',
  severidade: 'Perigo Potencial',
  aviso_cor: '#FFFE00',
  riscos: 'Chuva entre 20 e 30 mm/h ou até 50 mm/dia, ventos intensos (40-60 km/h).',
  instrucoes: 'Evite usar aparelhos eletrônicos ligados à tomada.',
  encerrado: false,
};

test('keeps only open alerts that include Valença, soonest first', () => {
  const raw = {
    hoje: [
      { ...base, id_aviso: 2, geocodes: '3300100,3306107', inicio: '2026-12-05 09:00', fim: '2026-12-05 18:00' },
      { ...base, id_aviso: 3, geocodes: '4300034', inicio: '2026-12-05 09:00', fim: '2026-12-06 18:00' },
      { ...base, id_aviso: 4, geocodes: '3306107', inicio: '2026-12-04 09:00', fim: '2026-12-05 08:00' },
      { ...base, id_aviso: 5, geocodes: '3306107', inicio: '2026-12-05 09:00', fim: '2026-12-05 23:00', encerrado: true },
    ],
    futuro: [
      { ...base, id_aviso: 1, geocodes: '3306107', data_inicio: '2026-12-04T00:00:00.000Z', hora_inicio: '00:01', data_fim: '2026-12-06T00:00:00.000Z', hora_fim: '23:59', severidade: 'Perigo', aviso_cor: '#FFA500' },
    ],
  };
  const out = valencaAlerts(raw, '2026-12-05T12:00');
  assert.deepEqual(out.map((a) => a.id), [1, 2]);
  assert.deepEqual(out[0], {
    id: 1, event: 'Tempestade', severity: 'Perigo', color: '#FFA500', risks: base.riscos, advice: base.instrucoes,
    start: '2026-12-04T00:01', end: '2026-12-06T23:59', url: 'https://alertas2.inmet.gov.br/1',
  });
});

test('the same INMET alert listed twice counts once', () => {
  const a = { ...base, id_aviso: 9, geocodes: '3306107', inicio: '2026-12-05 09:00', fim: '2026-12-05 18:00' };
  assert.equal(valencaAlerts({ hoje: [a], futuro: [a] }, '2026-12-05T10:00').length, 1);
});

test('risks and advice that come as lists are joined', () => {
  const a = { ...base, id_aviso: 7, geocodes: '3306107', inicio: '2026-12-05 09:00', fim: '2026-12-05 18:00', riscos: ['Queda de galhos.', 'Alagamentos.'], instrucoes: ['Não se abrigue sob árvores.'] };
  const [out] = valencaAlerts({ hoje: [a] }, '2026-12-05T10:00');
  assert.equal(out.risks, 'Queda de galhos. Alagamentos.');
  assert.equal(out.advice, 'Não se abrigue sob árvores.');
});
