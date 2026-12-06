/**
 * Turns SICONFI API rows into data/finances.json years (ADR 0020). Pure
 * functions, tested with real responses in tests/fixtures.
 */
import type { FinanceYear } from '../site/src/schemas/finances.ts';

export const API = 'https://apidatalake.tesouro.gov.br/ords/siconfi/tt';
export const VALENCA = 3306107;

/** Neighbouring municipalities compared on the money page (ADR 0039): IBGE code and the name SICONFI gives. */
export const NEIGHBOURS = [
  { ibge: 3306107, name: 'Valença' },
  { ibge: 3300308, name: 'Barra do Piraí' },
  { ibge: 3306206, name: 'Vassouras' },
  { ibge: 3304409, name: 'Rio das Flores' },
];

export interface Row {
  exercicio: number;
  populacao: number;
  coluna: string;
  conta: string;
  valor: number;
  rotulo?: string;
}

/** The 28 functions of Portaria MOG 42/1999, used to tell functions from subfunctions in the RREO, which has no codes. */
export const FUNCTIONS = [
  'Legislativa', 'Judiciária', 'Essencial à Justiça', 'Administração', 'Defesa Nacional', 'Segurança Pública',
  'Relações Exteriores', 'Assistência Social', 'Previdência Social', 'Saúde', 'Trabalho', 'Educação', 'Cultura',
  'Direitos da Cidadania', 'Urbanismo', 'Habitação', 'Saneamento', 'Gestão Ambiental', 'Ciência e Tecnologia',
  'Agricultura', 'Organização Agrária', 'Indústria', 'Comércio e Serviços', 'Comunicações', 'Energia', 'Transporte',
  'Desporto e Lazer', 'Encargos Especiais',
];

const round = (n: number) => Math.round(n * 100) / 100;

/** "FU04 - Demais Subfunções" -> "Demais subfunções"; "04.122 - Administração Geral" -> "Administração Geral". */
function cleanName(conta: string): string {
  return conta.replace(/^(\d{2}(\.\d{3})?|FU\d{2})\s*-\s*/, '').replace('Demais Subfunções', 'Demais subfunções').trim();
}

function build(year: number, population: number, list: { name: string; value: number; isFunction: boolean }[]) {
  const functions: FinanceYear['functions'] = [];
  for (const item of list) {
    if (item.isFunction) functions.push({ name: item.name, value: round(item.value), subfunctions: [] });
    else if (functions.length && item.value > 0) functions.at(-1)!.subfunctions.push({ name: item.name, value: round(item.value) });
  }
  const kept = functions.filter((f) => f.value > 0);
  for (const f of kept) f.subfunctions.sort((a, b) => b.value - a.value);
  kept.sort((a, b) => b.value - a.value);
  return { year, population, total: round(kept.reduce((s, f) => s + f.value, 0)), functions: kept };
}

/** DCA Anexo I-E, column "Despesas Liquidadas", block "Despesas Exceto Intraorçamentárias". */
export function fromDca(rows: Row[], source: string): FinanceYear {
  const liq = rows.filter((r) => r.coluna === 'Despesas Liquidadas');
  if (!liq.length) throw new Error('DCA: no "Despesas Liquidadas" rows');
  const end = liq.findIndex((r) => r.conta === 'Despesas Intraorçamentárias');
  const block = (end === -1 ? liq : liq.slice(0, end)).filter((r) => r.conta !== 'Despesas Exceto Intraorçamentárias');
  const list = block.map((r) => ({ name: cleanName(r.conta), value: r.valor, isFunction: /^\d{2} - /.test(r.conta) }));
  return { ...build(liq[0].exercicio, liq[0].populacao, list), report: 'DCA', source };
}

/** RREO Anexo 02, column "Despesas liquidadas até o bimestre", block "Exceto Intra-Orçamentárias". */
export function fromRreo(rows: Row[], bimester: number, source: string): FinanceYear {
  const liq = rows.filter(
    (r) => r.coluna.startsWith('DESPESAS LIQUIDADAS ATÉ O BIMESTRE') && (r.rotulo ?? '').startsWith('Total das Despesas Exceto'),
  );
  if (!liq.length) throw new Error('RREO: no "Despesas liquidadas até o bimestre" rows');
  const list = liq
    .filter((r) => !/^DESPESAS \(|^TOTAL/.test(r.conta))
    .map((r) => ({ name: cleanName(r.conta), value: r.valor, isFunction: FUNCTIONS.includes(r.conta.trim()) }));
  return { ...build(liq[0].exercicio, liq[0].populacao, list), report: 'RREO', bimester, source };
}

export const dcaUrl = (year: number, ente: number = VALENCA) =>
  `${API}/dca?an_exercicio=${year}&no_anexo=DCA-Anexo%20I-E&id_ente=${ente}`;
export const rreoUrl = (year: number, bimester: number) =>
  `${API}/rreo?an_exercicio=${year}&nr_periodo=${bimester}&co_tipo_demonstrativo=RREO&no_anexo=RREO-Anexo%2002&id_ente=${VALENCA}`;
