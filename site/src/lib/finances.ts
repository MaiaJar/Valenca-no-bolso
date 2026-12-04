/** Formatting and comparisons for "Para onde vai o dinheiro" (ADR 0020). Tested in tests/finances.test.ts. */
import type { FinanceYear } from '../schemas/finances';

const nf = (digits: number) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** 131180684.85 -> "R$ 131,2 milhões"; 412841.53 -> "R$ 413 mil"; 9720.97 -> "R$ 9.721" (exact below 100 mil). */
export function money(value: number): string {
  if (value >= 1e6) return `R$ ${nf(1).format(value / 1e6)} ${value >= 2e6 ? 'milhões' : 'milhão'}`;
  if (value >= 1e5) return `R$ ${nf(0).format(value / 1e3)} mil`;
  return `R$ ${nf(0).format(value)}`;
}

/** Whole reais per person: 5466.12 -> "R$ 5.466". */
export function perPerson(value: number, population: number): string {
  return `R$ ${nf(0).format(value / population)}`;
}

/** Share of the total with one decimal, "33,2%"; under 0.1% shows "menos de 0,1%". */
export function share(value: number, total: number): string {
  const p = (value / total) * 100;
  return p < 0.1 ? 'menos de 0,1%' : `${nf(1).format(p)}%`;
}

/** Change from one year to the next, "+12%" / "-3%", or null when there is nothing to compare. */
export function change(now: number, before: number | undefined): string | null {
  if (!before) return null;
  const p = Math.round(((now - before) / before) * 100);
  return `${p > 0 ? '+' : ''}${p}%`;
}

const MONTHS = ['fevereiro', 'abril', 'junho', 'agosto', 'outubro', 'dezembro'];

/** "o ano todo" for the DCA, "janeiro a agosto" for the 4th bimester of the RREO. */
export function periodLabel(y: FinanceYear): string {
  return y.report === 'DCA' ? `${y.year}, o ano todo` : `${y.year}, de janeiro a ${MONTHS[y.bimester! - 1]}`;
}

/** What each function covers, in plain words, from the federal classification (Portaria MOG 42/1999). */
export const FUNCTION_NOTES: Record<string, string> = {
  Saúde: 'Postos, atendimento hospitalar e ambulatorial, remédios e vigilância em saúde.',
  Educação: 'Escolas, creches e educação de jovens e adultos da rede municipal.',
  Administração: 'O funcionamento da Prefeitura: setores de apoio, planejamento, sistemas e comunicação.',
  'Previdência Social': 'Aposentadorias e pensões dos servidores e contribuições previdenciárias.',
  Urbanismo: 'Obras e serviços urbanos, como conservação de ruas, iluminação e limpeza.',
  'Encargos Especiais': 'Pagamento de dívidas e outros encargos que não são de uma área específica.',
  'Assistência Social': 'Atendimento a famílias, crianças, adolescentes e idosos.',
  Legislativa: 'Despesas da função legislativa registradas nas contas da Prefeitura.',
  'Comércio e Serviços': 'Turismo e apoio ao comércio.',
  'Segurança Pública': 'Guarda e policiamento.',
};
