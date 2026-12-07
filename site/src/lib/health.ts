/** Labels for the Saúde page (ADR 0060). Tested in tests/health.test.ts. */
import type { HealthService } from '../schemas/health';

export const groupInfo: Record<HealthService['group'], { title: string; lead: string }> = {
  urgencia: { title: 'UPA e pronto-socorro', lead: 'Para urgência. Em emergência grave, ligue 192 (SAMU).' },
  hospital: { title: 'Hospitais', lead: '' },
  posto: { title: 'Postos de saúde', lead: 'A porta de entrada do SUS: consulta, vacina, curativo e encaminhamento. Procure o do seu bairro.' },
  publico: { title: 'Serviços públicos especializados', lead: 'Saúde mental, dentista, fisioterapia, laboratório e outros serviços da rede pública.' },
  clinica: { title: 'Clínicas', lead: 'Particulares e filantrópicas. Pergunte se atendem pelo SUS ou pelo seu plano antes de ir.' },
  exames: { title: 'Laboratórios e exames de imagem', lead: 'Exame de sangue, raio X, ultrassom e outros.' },
};

export const sectorLabel: Record<HealthService['sector'], string> = {
  publico: 'Público',
  filantropico: 'Filantrópico',
  particular: 'Particular',
};

/** Section anchors, also used by the search shortcuts. */
export const groupAnchor: Record<HealthService['group'], string> = {
  urgencia: 'urgencia',
  hospital: 'hospitais',
  posto: 'postos',
  publico: 'servicos-publicos',
  clinica: 'clinicas',
  exames: 'exames',
};

/**
 * "Pelo SUS": for the needs people search for (dentista, psicólogo...), the
 * public way in, pointing at services of data/health.json by CNES code. The
 * private offices of one professional are not listed (ADR 0060); this is the
 * free path, and the Google Maps link stays for private ones.
 * A code missing from the data just drops that service from the box.
 */
export interface SusPath {
  id: string;
  need: string;
  how: string;
  cnes: string[];
  maps?: string;
}

export const SUS_PATHS: SusPath[] = [
  {
    id: 'dentista',
    need: 'Dentista',
    how: 'Comece pelo posto do seu bairro. Tratamentos especializados, como canal e prótese, são feitos no Centro de Especialidades Odontológicas, em geral com encaminhamento do posto.',
    cnes: ['2292769'],
    maps: 'dentista',
  },
  {
    id: 'saude-mental',
    need: 'Psicólogo e saúde mental',
    how: 'O posto do bairro atende e encaminha. O CAPS é o serviço de saúde mental do SUS: o CAPS AD cuida de álcool e drogas, e o CAPSi de crianças e adolescentes.',
    cnes: ['2697394', '6844022', '6839134'],
    maps: 'psicólogo',
  },
  {
    id: 'fisioterapia',
    need: 'Fisioterapia',
    how: 'Com o pedido do médico, no Centro Municipal de Fisioterapia.',
    cnes: ['2292939'],
    maps: 'fisioterapeuta',
  },
  {
    id: 'exames',
    need: 'Exames',
    how: 'O médico do posto pede o exame, a Secretaria de Saúde marca e a coleta é no Laboratório Municipal.',
    cnes: ['2295601'],
  },
  {
    id: 'remedio',
    need: 'Remédio',
    how: 'Com receita do SUS, na Farmácia Municipal. À noite e no domingo, veja a farmácia de plantão.',
    cnes: ['5935911'],
  },
  {
    id: 'idoso',
    need: 'Saúde do idoso',
    how: 'Além do posto do bairro, o Centro de Atenção à Saúde do Idoso.',
    cnes: ['5667585'],
  },
  {
    id: 'crianca',
    need: 'Consulta de criança',
    how: 'No posto do bairro. À noite, no fim de semana ou com urgência, na UPA, aberta 24 horas.',
    cnes: ['3032175'],
    maps: 'pediatra',
  },
];
