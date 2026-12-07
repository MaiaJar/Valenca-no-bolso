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
