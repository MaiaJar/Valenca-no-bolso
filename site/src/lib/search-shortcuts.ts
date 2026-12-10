/**
 * Shortcuts of the site search (ADR 0059): everyday words that go straight to
 * the page that answers them. Pagefind ranks by the words in each page, so a
 * law article that says "polícia" twice beat the phone list; these words put
 * the practical page first. Each keyword is matched as the start of a typed
 * word, without accents ("bombeiro" matches "bombeiros").
 * Tested in tests/search-shortcuts.test.ts.
 */
export interface Shortcut {
  path: string;
  title: string;
  hint: string;
  words: string[];
}

import whereToRaw from '../../../data/where-to.json';

export const SHORTCUTS: Shortcut[] = [
  {
    path: '/telefones/#emergencia',
    title: 'Telefones de emergência',
    hint: 'SAMU, Bombeiros, Polícia Militar, Defesa Civil e pronto-socorro',
    words: ['emergencia', 'samu', 'ambulancia', 'bombeiro', 'policia', 'delegacia', 'pronto socorro', 'socorro', 'defesa civil'],
  },
  {
    path: '/saude/#urgencia',
    title: 'UPA e pronto-socorro',
    hint: 'onde ser atendido com urgência, aberto 24 horas',
    words: ['upa', 'pronto atendimento', 'urgencia', 'plantao medico'],
  },
  {
    path: '/saude/#hospitais',
    title: 'Hospitais',
    hint: 'endereço e telefone dos hospitais da cidade e dos distritos',
    words: ['hospital', 'internacao', 'maternidade', 'santa casa'],
  },
  {
    path: '/saude/#exames',
    title: 'Laboratórios e exames de imagem',
    hint: 'exame de sangue, raio X e ultrassom',
    words: ['laboratorio', 'exame de sangue', 'raio x', 'ultrassom', 'ultrasom', 'tomografia', 'ressonancia', 'mamografia'],
  },
  {
    path: '/saude/#sus-dentista',
    title: 'Dentista pelo SUS',
    hint: 'posto do bairro e Centro de Especialidades Odontológicas, e particulares no mapa',
    words: ['dentista', 'odonto', 'odontologia', 'dente', 'protese', 'aparelho dental'],
  },
  {
    path: '/saude/#sus-saude-mental',
    title: 'Psicólogo e saúde mental pelo SUS',
    hint: 'posto, CAPS, CAPS AD e CAPSi',
    words: ['psicologo', 'psicologa', 'psiquiatra', 'saude mental', 'caps', 'ansiedade', 'depressao', 'terapia'],
  },
  {
    path: '/saude/#sus-fisioterapia',
    title: 'Fisioterapia pelo SUS',
    hint: 'Centro Municipal de Fisioterapia',
    words: ['fisioterapia', 'fisioterapeuta', 'fisio'],
  },
  {
    path: '/saude/',
    title: 'Saúde em Valença',
    hint: 'UPA, hospitais, postos, serviços públicos, clínicas e laboratórios',
    words: ['saude', 'clinica', 'pediatra', 'ginecologista', 'cardiologista', 'ortopedista', 'oftalmologista', 'especialista', 'saude mental', 'idoso'],
  },
  {
    path: '/telefones/#saude',
    title: 'Postos de saúde',
    hint: 'telefone e endereço do posto (ESF) de cada bairro',
    words: ['posto de saude', 'posto medico', 'esf', 'ubs', 'postinho', 'medico', 'consulta'],
  },
  {
    path: '/telefones/#saude-central',
    title: 'Vacina, exames e serviços de saúde',
    hint: 'Central de Imunização, marcação de exames e as Casas de Saúde',
    words: ['vacina', 'vacinacao', 'imunizacao', 'marcacao de exame', 'marcar exame', 'marcacao'],
  },
  {
    path: '/telefones/#servicos-cidade',
    title: 'Iluminação, limpeza, água e trânsito',
    hint: 'para pedir conserto de poste, limpeza, falta de água e problemas no trânsito',
    words: ['buraco', 'poste', 'iluminacao', 'lampada', 'falta de agua', 'sem agua', 'esgoto', 'transito', 'limpeza', 'capina'],
  },
  {
    path: '/telefones/#assistencia',
    title: 'Assistência social',
    hint: 'CRAS, CREAS, Cadastro Único e Bolsa Família',
    words: ['cras', 'creas', 'cadastro unico', 'cadunico', 'bolsa familia', 'assistencia social', 'cesta basica', 'auxilio'],
  },
  {
    path: '/telefones/#outros',
    title: 'Guarda Municipal e Câmara',
    hint: 'telefones da Guarda, da Câmara de Vereadores e do Previ',
    words: ['guarda', 'camara', 'vereador'],
  },
  {
    path: '/telefones/',
    title: 'Telefones e endereços',
    hint: 'Prefeitura, secretarias, subprefeituras e Ouvidoria',
    words: ['telefone', 'contato', 'endereco', 'ouvidoria', 'reclamacao', 'secretaria', 'subprefeitura', 'prefeito', 'gabinete', 'whatsapp'],
  },
  {
    path: '/emprego/',
    title: 'Emprego em Valença',
    hint: 'vagas do SINE e como se cadastrar',
    words: ['emprego', 'vaga', 'vagas de emprego', 'sine', 'balcao de empregos', 'trabalho', 'curriculo', 'desempregado'],
  },
  {
    path: '/oportunidades/',
    title: 'Oportunidades',
    hint: 'concursos, processos seletivos e cursos gratuitos',
    words: ['estagio', 'jovem aprendiz', 'aprendiz', 'concurso', 'processo seletivo', 'seletivo', 'curso'],
  },
  {
    path: '/faculdades/',
    title: 'Faculdades em Valença',
    hint: 'cursos presenciais e a distância, e como entrar pelo Enem, Sisu, Prouni e Fies',
    words: ['faculdade', 'universidade', 'graduacao', 'curso superior', 'ead', 'enem', 'sisu', 'prouni', 'fies', 'vestibular', 'unifaa', 'cefet', 'polo'],
  },
  {
    path: '/escolas/',
    title: 'Escolas em Valença',
    hint: 'municipais, estaduais e particulares, da creche ao ensino médio',
    words: ['escola', 'colegio', 'creche', 'matricula', 'ensino medio', 'educacao infantil'],
  },
  {
    path: '/farmacias/',
    title: 'Farmácia de plantão',
    hint: 'qual farmácia está aberta hoje à noite, domingo e feriado',
    words: ['farmacia', 'drogaria', 'remedio', 'plantao', 'manipulacao', 'homeopatia', 'farmacia de manipulacao'],
  },
  {
    path: '/onibus/',
    title: 'Ônibus',
    hint: 'horários das linhas da cidade e dos distritos',
    words: ['onibus', 'rodoviaria', 'linha', 'passagem', 'horario de onibus'],
  },
  {
    path: '/coleta/',
    title: 'Coleta de lixo',
    hint: 'dia e turno da coleta no seu bairro',
    words: ['lixo', 'coleta', 'reciclagem', 'reciclavel', 'entulho'],
  },
  {
    path: '/bairros/',
    title: 'Bairros e lugares',
    hint: 'o essencial de cada bairro: posto, coleta e ônibus',
    words: ['mapa', 'bairro', 'cep', 'rua'],
  },
  {
    path: '/feriados/',
    title: 'Feriados em Valença',
    hint: 'nacionais, do estado e da cidade',
    words: ['feriado', 'ponto facultativo', 'recesso'],
  },
  {
    path: '/fim-de-ano/',
    title: 'Fim de ano em Valença',
    hint: 'plantões, ônibus e eventos de Natal e Ano Novo',
    words: ['natal', 'reveillon', 'ano novo', 'fim de ano'],
  },
  {
    path: '/turismo/#hospedagem',
    title: 'Onde ficar',
    hint: 'hotéis, pousadas e hotéis-fazenda com cadastro no Ministério do Turismo',
    words: ['hotel', 'pousada', 'hospedagem', 'onde ficar', 'hotel fazenda', 'chale', 'cama e cafe'],
  },
  {
    path: '/turismo/',
    title: 'Turismo e passeios',
    hint: 'o que visitar na cidade e nos distritos',
    words: ['turismo', 'turistico', 'passeio', 'ponto turistico', 'cachoeira', 'museu', 'fazenda', 'mirante', 'serenata', 'seresta', 'tunel', 'queijaria', 'trilha', 'parque estadual', 'locomotiva', 'quilombo', 'catedral', 'visitar'],
  },
  {
    path: '/agenda/',
    title: 'Agenda cultural',
    hint: 'teatro, shows e festas da cidade',
    words: ['evento', 'show', 'festa', 'teatro', 'cultura', 'o que fazer', 'programacao', 'sesc'],
  },
  {
    path: '/chuva/',
    title: 'Chuva forte: o que fazer',
    hint: 'avisos de temporal e para quem ligar',
    words: ['chuva', 'enchente', 'alagamento', 'temporal', 'deslizamento', 'previsao do tempo'],
  },
  {
    path: '/dinheiro/',
    title: 'Para onde vai o dinheiro',
    hint: 'gastos, contratos e salários da Prefeitura',
    words: ['gasto', 'salario', 'dinheiro', 'contrato', 'orcamento', 'despesa'],
  },
  {
    path: '/pergunte/',
    title: 'Pergunte às leis',
    hint: 'perguntas comuns sobre IPTU, obras, calçada e comércio, e busca nos artigos',
    words: ['iptu', 'imposto', 'taxa', 'alvara', 'nota fiscal', 'iss', 'itbi', 'codigo de posturas', 'lei', 'calcada', 'som alto', 'barulho', 'terreno baldio', 'muro', 'ambulante', 'cortar arvore', 'queimada', 'habite-se', 'licenca de obra'],
  },
  {
    path: '/pedir-informacao/',
    title: 'Como pedir informação à Prefeitura',
    hint: 'pela Lei de Acesso à Informação',
    words: ['lei de acesso', 'lai', 'pedir informacao', 'transparencia'],
  },
];

/** "Onde resolver" items bring their own words (data/where-to.json, ADR 0063). */
const WHERE_TO: Shortcut[] = whereToRaw.items.map((i) => ({
  path: `/onde-resolver/#${i.id}`,
  title: i.title,
  hint: i.summary.split('. ')[0],
  words: i.words,
}));

export const ALL_SHORTCUTS: Shortcut[] = [...SHORTCUTS, ...WHERE_TO];

export const fold = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/**
 * Shortcuts for a query, best first (at most `max`). A keyword matches when
 * each of its words starts one of the typed words in order. Longer keywords
 * win, so "posto de saúde" picks the posts, not the generic phone page.
 */
export function shortcutsFor(query: string, list: Shortcut[] = ALL_SHORTCUTS, max = 2): Shortcut[] {
  const typed = fold(query).split(/[^a-z0-9]+/).filter(Boolean);
  if (!typed.length) return [];
  const score = (word: string) => {
    const parts = fold(word).split(/[^a-z0-9]+/).filter(Boolean);
    for (let i = 0; i + parts.length <= typed.length; i++) {
      if (parts.every((p, j) => typed[i + j].startsWith(p) && typed[i + j].length - p.length <= 2)) return parts.join(' ').length;
    }
    return 0;
  };
  return list
    .map((s, order) => ({ s, order, best: Math.max(...s.words.map(score)) }))
    .filter((x) => x.best > 0)
    .sort((a, b) => b.best - a.best || a.order - b.order)
    .slice(0, max)
    .map((x) => x.s);
}

/**
 * Words of shops and private services (ADR 0064). The site lists public
 * services, so for these the Google Maps search comes first and what the site
 * has (a law, the Academia da Saúde) comes below it.
 */
export const COMMERCE_WORDS = [
  'loja', 'academia', 'restaurante', 'lanchonete', 'pizzaria', 'pizza', 'hamburgueria', 'hamburguer', 'sushi', 'acai',
  'bar', 'padaria', 'mercado', 'supermercado', 'acougue', 'hortifruti', 'sorveteria', 'cafeteria', 'doceria', 'salao',
  'cabeleireiro', 'barbearia', 'manicure', 'otica', 'oculos', 'pet shop', 'petshop', 'oficina', 'mecanico',
  'borracharia', 'autopecas', 'auto pecas', 'posto de gasolina', 'loterica', 'banco', 'caixa eletronico', 'papelaria',
  'livraria', 'floricultura', 'material de construcao', 'celular', 'assistencia tecnica', 'costureira', 'lavanderia',
  'chaveiro', 'uber', 'taxi', 'mototaxi', 'delivery', 'shopping', 'magazine', 'boutique', 'roupa', 'sapato', 'calcado',
  'presente', 'brinquedo', 'moveis', 'eletrodomestico', 'construtora', 'imobiliaria', 'aluguel', 'buffet', 'festa infantil',
];

/** True when the query looks like a search for a shop or private service. */
export function looksLikeCommerce(query: string): boolean {
  const probe: Shortcut = { path: '/', title: '', hint: '', words: COMMERCE_WORDS };
  return shortcutsFor(query, [probe], 1).length > 0;
}

/** Small words that say nothing about what is searched. */
const STOP = new Set([
  'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas', 'ao', 'aos', 'com', 'para', 'pra', 'pro', 'por', 'pelo', 'pela',
  'uma', 'um', 'os', 'as', 'se', 'eu', 'me', 'meu', 'minha', 'the', 'onde', 'qual', 'quais', 'como', 'quando', 'tem', 'ter',
  'que', 'nao', 'pode', 'posso', 'preciso', 'quero', 'fazer', 'faco', 'sobre', 'lugar', 'local', 'tomei', 'levei',
]);

/** Typed words that matter, folded ("Loja da Cem" -> ["loja", "cem"]). */
export function keyWords(query: string): string[] {
  return fold(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !STOP.has(w));
}

/**
 * Whether every typed word shows up in this piece of text, matching the start
 * of a word with up to two letters of slack ("escolas" finds "escola"). Used on
 * one passage at a time (the excerpt Pagefind shows, a section title), so the
 * words have to appear together: "loja cem" no longer matches a page that has
 * "loja" at the top and "Cem" in a laboratory name far below (ADR 0064).
 */
export function hasAllWords(text: string, query: string): boolean {
  // Small words are never a match: "parar" must not be found in "para" (ADR 0067).
  const words = new Set(fold(text).split(/[^a-z0-9]+/).filter((x) => !STOP.has(x)));
  const wanted = keyWords(query);
  if (!wanted.length) return false;
  return wanted.every((w) => {
    if (w.length <= 3) return words.has(w);
    const stem = w.slice(0, Math.max(4, w.length - 2));
    for (const x of words) if (x.startsWith(stem) && x.length - stem.length <= 4) return true;
    return false;
  });
}
