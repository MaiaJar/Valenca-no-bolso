import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buyerName, openTenders } from '../scripts/pncp-tenders.ts';

const record = (over: Record<string, unknown> = {}) => ({
  numeroControlePNCP: '29076130000190-1-000388/2026',
  anoCompra: 2026,
  sequencialCompra: 388,
  orgaoEntidade: { cnpj: '29076130000190', razaoSocial: 'MUNICIPIO DE VALENCA', poderId: 'E' },
  unidadeOrgao: { codigoIbge: '3306107', nomeUnidade: 'PREFEITURA', municipioNome: 'Valença' },
  modalidadeNome: 'Pregão - Eletrônico',
  objetoCompra: 'Manutenção  preventiva e corretiva da frota municipal',
  valorTotalEstimado: 5978785.02,
  srp: true,
  dataAberturaProposta: '2026-11-26T09:55:00',
  dataEncerramentoProposta: '2026-12-10T13:00:00',
  situacaoCompraNome: 'Divulgada no PNCP',
  linkSistemaOrigem: 'https://cnetmobile.estaleiro.serpro.gov.br/comprasnet-web/public/compras/acompanhamento-compra?compra=1',
  ...over,
});

test('local bodies get a plain name; others keep the official one', () => {
  assert.equal(buyerName('MUNICIPIO DE VALENCA'), 'Prefeitura de Valença');
  assert.equal(buyerName('CÂMARA MUNICIPAL DE VALENÇA'), 'Câmara Municipal de Valença');
  assert.equal(buyerName('COMANDO DO EXERCITO'), 'Exército Brasileiro');
  assert.equal(buyerName('FUNDACAO X'), 'FUNDACAO X');
});

test('open purchases, soonest closing first, with the PNCP page link', () => {
  const { tenders, skipped } = openTenders(
    [
      record(),
      record({ numeroControlePNCP: 'b', sequencialCompra: 1, dataEncerramentoProposta: '2026-12-07T13:00:00', situacaoCompraNome: 'Suspensa', srp: false, valorTotalEstimado: 0 }),
      record({ numeroControlePNCP: 'closed', dataEncerramentoProposta: '2026-12-01T10:00:00' }),
      record({ numeroControlePNCP: 'elsewhere', unidadeOrgao: { codigoIbge: '3300308' } }),
      { broken: true },
    ],
    '2026-12-06T14:30',
  );
  assert.equal(skipped, 1);
  assert.deepEqual(tenders.map((t) => t.id), ['b', '29076130000190-1-000388/2026']);
  const t = tenders[1];
  assert.equal(t.buyer, 'Prefeitura de Valença');
  assert.equal(t.object, 'Manutenção preventiva e corretiva da frota municipal');
  assert.equal(t.closes, '2026-12-10T13:00');
  assert.equal(t.priceRegistry, true);
  assert.equal(t.pncpUrl, 'https://pncp.gov.br/app/editais/29076130000190/2026/388');
  assert.equal(tenders[0].estimatedBRL, null);
  assert.equal(tenders[0].status, 'Suspensa');
});
