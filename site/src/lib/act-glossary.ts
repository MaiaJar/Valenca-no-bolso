/**
 * "O que é isso?" for the Boletim (ADR 0047): what each kind of act means, in
 * plain words, with the law that defines it. Text written by us; the links
 * lead to the Lei Orgânica on this site or to the federal laws on planalto.gov.br.
 */

export interface LegalBase {
  label: string;
  /** Site path (starts with /) or https URL. */
  href: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  text: string;
  /** How to spot it in the Boletim. */
  example?: string;
  bases: LegalBase[];
}

export interface GlossarySection {
  id: string;
  title: string;
  terms: GlossaryTerm[];
}

const LO = (art: number, label = `Lei Orgânica de Valença, art. ${art}`): LegalBase => ({ label, href: `/pergunte/lei-organica/art-${art}/` });
const L14133 = (arts: string): LegalBase => ({
  label: `Lei federal 14.133/2021 (licitações), ${arts}`,
  href: 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm',
});
const L4320: LegalBase = {
  label: 'Lei federal 4.320/1964 (orçamento público), arts. 40 a 46',
  href: 'https://www.planalto.gov.br/ccivil_03/leis/l4320.htm',
};

export const GLOSSARY: GlossarySection[] = [
  {
    id: 'normas',
    title: 'Leis e regras',
    terms: [
      {
        id: 'lei',
        term: 'Lei',
        text: 'Regra votada e aprovada pela Câmara de Vereadores e sancionada pelo Prefeito. Vale para todo mundo na cidade. Impostos e o orçamento do ano, por exemplo, só podem ser criados ou aprovados por lei.',
        example: '"LEI Nº 4.070/2026"',
        bases: [LO(37), LO(69)],
      },
      {
        id: 'decreto',
        term: 'Decreto',
        text: 'Ato assinado pelo Prefeito, sem votação na Câmara. Serve para pôr uma lei em prática, organizar a Prefeitura, abrir créditos no orçamento dentro do que a lei permite, declarar uma área de utilidade pública ou decretar ponto facultativo. Um decreto não pode contrariar a lei.',
        example: '"DECRETO Nº 188, DE 30 DE JULHO DE 2026"',
        bases: [LO(94)],
      },
      {
        id: 'credito-adicional',
        term: 'Crédito adicional (suplementar, especial)',
        text: 'Mudança no orçamento do ano. "Suplementar" reforça um gasto que já estava previsto mas ficou curto. "Especial" cria um gasto que não estava previsto. O dinheiro sai de outra parte do orçamento, de arrecadação acima do esperado ou de sobra do ano anterior, e precisa de autorização em lei. É um dos decretos mais comuns no Boletim.',
        example: '"Dispõe sobre a abertura de Crédito Adicional Suplementar"',
        bases: [L4320, LO(94)],
      },
      {
        id: 'resolucao',
        term: 'Resolução',
        text: 'Decisão de um órgão coletivo, como a Câmara ou um conselho municipal (de saúde, de assistência social, de educação). Vale para os assuntos daquele órgão.',
        bases: [LO(36)],
      },
      {
        id: 'portaria',
        term: 'Portaria',
        text: 'Ato que trata de uma pessoa ou de um caso específico: nomear ou exonerar servidor, mudar alguém de setor, conceder licença, abrir sindicância. Por tratarem de pessoas, aqui no site as portarias aparecem só contadas. Os nomes ficam no PDF.',
        bases: [LO(94)],
      },
      {
        id: 'errata',
        term: 'Errata ou retificação',
        text: 'Correção de algo publicado antes com erro, como uma data, um nome ou um valor. Vale o texto corrigido.',
        bases: [],
      },
    ],
  },
  {
    id: 'selecao',
    title: 'Concursos e seleções',
    terms: [
      {
        id: 'edital',
        term: 'Edital',
        text: 'O documento com todas as regras de um concurso, de uma seleção ou de uma licitação: quem pode participar, prazos, documentos e como será a escolha.',
        bases: [],
      },
      {
        id: 'processo-seletivo',
        term: 'Processo seletivo (contrato temporário)',
        text: 'Seleção mais simples que um concurso, para contratar por tempo determinado quando há necessidade temporária, como substituir professores. Quem entra assim tem contrato com prazo para acabar e não vira servidor efetivo.',
        bases: [LO(94)],
      },
      {
        id: 'convocacao',
        term: 'Convocação',
        text: 'Chamada dos aprovados para a próxima etapa ou para assumir a vaga, com prazo para se apresentar. Quem perde o prazo pode perder a vaga, conforme o edital.',
        bases: [],
      },
      {
        id: 'homologacao',
        term: 'Homologação',
        text: 'A aprovação final do resultado de um concurso, seleção ou licitação. Depois dela, o resultado vale oficialmente.',
        bases: [],
      },
    ],
  },
  {
    id: 'gastos',
    title: 'Compras e contratos',
    terms: [
      {
        id: 'licitacao',
        term: 'Licitação e aviso de licitação',
        text: 'Licitação é a disputa entre empresas para vender à Prefeitura, e a regra geral para qualquer compra. O aviso anuncia a disputa: o que será comprado, quando e onde. O pregão eletrônico é a forma mais usada para produtos e serviços comuns: as empresas dão lances pela internet e vence o menor preço.',
        example: '"AVISO DE LICITAÇÃO"',
        bases: [L14133('arts. 28 e 54')],
      },
      {
        id: 'dispensa',
        term: 'Dispensa de licitação',
        text: 'Casos em que a lei deixa comprar sem a disputa completa, como compras de valor baixo, emergências ou quando a licitação não teve interessados. Na dispensa eletrônica ainda há uma disputa rápida de preços pela internet.',
        example: '"AVISO DE DISPENSA ELETRÔNICA"',
        bases: [L14133('art. 75')],
      },
      {
        id: 'inexigibilidade',
        term: 'Inexigibilidade de licitação',
        text: 'Quando não dá para fazer disputa, porque só uma empresa ou pessoa pode fazer aquilo: um fornecedor exclusivo, um artista para um show, um serviço técnico muito específico. A Prefeitura precisa justificar a escolha e o preço.',
        example: '"INEXIGIBILIDADE DE LICITAÇÃO", comum nas contratações de shows',
        bases: [L14133('art. 74')],
      },
      {
        id: 'registro-de-precos',
        term: 'Ata de registro de preços',
        text: 'Resultado de uma licitação em que os preços ficam registrados por um período, em geral um ano. A Prefeitura compra aos poucos, quando precisa, sem obrigação de comprar tudo. Por isso o valor na ata costuma ser o preço de cada unidade.',
        example: '"ATA DE REGISTRO DE PREÇOS Nº 033/2026"',
        bases: [L14133('arts. 82 a 86')],
      },
      {
        id: 'extrato',
        term: 'Extrato de contrato',
        text: 'Resumo de um contrato assinado: com quem, para quê, por quanto e por quanto tempo. O contrato completo fica no processo.',
        example: '"EXTRATO DE CONTRATO"',
        bases: [L14133('art. 94')],
      },
      {
        id: 'termo-aditivo',
        term: 'Termo aditivo',
        text: 'Mudança num contrato que já existe: mais prazo, mais quantidade ou novo valor. A lei limita quanto um contrato pode crescer assim.',
        example: '"EXTRATO DE TERMO ADITIVO"',
        bases: [L14133('arts. 124 a 125')],
      },
    ],
  },
];
