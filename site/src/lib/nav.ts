/**
 * The site's pages grouped by what people come to do. One list feeds the
 * header menu and the "O que você procura?" tiles on the home page, so a new
 * page only needs to be added here to be findable everywhere.
 */
export interface NavLink {
  label: string;
  path: string;
  hint?: string;
}
export interface NavTheme {
  id: string;
  title: string;
  links: NavLink[];
}

export const THEMES: NavTheme[] = [
  {
    id: 'saude',
    title: 'Saúde e emergência',
    links: [
      { label: 'Saúde', path: '/saude/', hint: 'UPA, hospitais, postos, clínicas e laboratórios' },
      { label: 'Farmácia de plantão', path: '/farmacias/', hint: 'qual está aberta à noite' },
      { label: 'Telefones de emergência e postos', path: '/telefones/#emergencia', hint: '192, 193, 190 e unidades de saúde' },
      { label: 'Chuva forte: o que fazer', path: '/chuva/', hint: 'alertas no celular e o que fazer' },
    ],
  },
  {
    id: 'transporte',
    title: 'Ônibus',
    links: [
      { label: 'Horários e tarifas', path: '/onibus/', hint: 'para outras cidades e entre os distritos' },
    ],
  },
  {
    id: 'cidade',
    title: 'Dia a dia na cidade',
    links: [
      { label: 'Chegou em Valença?', path: '/chegou/', hint: 'o essencial da primeira semana' },
      { label: 'Coleta de lixo', path: '/coleta/', hint: 'em que dia passa na sua rua' },
      { label: 'Seu bairro', path: '/bairros/', hint: 'coleta, posto de saúde e emergência' },
      { label: 'Telefones e endereços', path: '/telefones/', hint: 'secretarias, distritos, Guarda, Câmara' },
      { label: 'Feriados', path: '/feriados/', hint: 'nacionais, do estado e da cidade' },
      { label: 'Escolas', path: '/escolas/', hint: 'municipais, estaduais e particulares' },
      { label: 'Onde resolver', path: '/onde-resolver/', hint: 'RG, CNH, título, CPF, INSS, Procon e Defensoria' },
    ],
  },
  {
    id: 'trabalho',
    title: 'Trabalho e estudo',
    links: [
      { label: 'Emprego', path: '/emprego/', hint: 'vagas do SINE e como se cadastrar' },
      { label: 'Concursos, cursos e editais', path: '/oportunidades/', hint: 'o que está com inscrição aberta' },
      { label: 'Faculdades', path: '/faculdades/', hint: 'cursos presenciais e a distância na cidade' },
      { label: 'Licitações abertas', path: '/licitacoes/', hint: 'o que os órgãos públicos estão comprando' },
    ],
  },
  {
    id: 'cultura',
    title: 'Cultura e lazer',
    links: [
      { label: 'Turismo e passeios', path: '/turismo/', hint: 'o que visitar e onde ficar' },
      { label: 'Agenda', path: '/agenda/', hint: 'shows e eventos da cidade' },
      { label: 'Calendário do mês', path: '/agenda/calendario/' },
      { label: 'Fim de ano', path: '/fim-de-ano/', hint: 'Natal e Ano Novo: plantões, ônibus e eventos' },
    ],
  },
  {
    id: 'prefeitura',
    title: 'Prefeitura e contas',
    links: [
      { label: 'Boletim Oficial explicado', path: '/boletim/', hint: 'o que saiu no diário da Prefeitura' },
      { label: 'Pergunte às leis', path: '/pergunte/', hint: 'o que as leis da cidade dizem' },
      { label: 'Leis novas', path: '/leis/', hint: 'as que saíram no Boletim' },
      { label: 'Para onde vai o dinheiro', path: '/dinheiro/', hint: 'gastos por área' },
      { label: 'Contratos recentes', path: '/contratos/', hint: 'o que a Prefeitura contratou' },
      { label: 'Pedir informação à Prefeitura', path: '/pedir-informacao/', hint: 'o passo a passo e um modelo pronto' },
    ],
  },
];
