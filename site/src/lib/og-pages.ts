/** Link previews for the main pages (ADR 0027): title and one line, under the illustration. */
export const PAGE_PREVIEWS: Record<string, { title: string; line: string }> = {
  inicio: { title: 'Valença no Bolso', line: 'Telefones, farmácia de plantão, ônibus, coleta, leis e Boletim Oficial, com fonte oficial' },
  farmacias: { title: 'Farmácia de plantão hoje', line: 'Qual está aberta à noite, nos domingos e feriados' },
  telefones: { title: 'Telefones e endereços', line: 'Prefeitura, secretarias, distritos, saúde e emergência' },
  coleta: { title: 'Coleta de lixo', line: 'Em que dia e turno o caminhão passa no seu bairro' },
  onibus: { title: 'Horários de ônibus', line: 'Para outras cidades e entre os distritos e o centro' },
  oportunidades: { title: 'Inscrições abertas', line: 'Concursos, cursos gratuitos e editais de Valença' },
  agenda: { title: 'Agenda da cidade', line: 'Festas, teatro e eventos de Valença' },
  dinheiro: { title: 'Para onde vai o dinheiro', line: 'Quanto a Prefeitura gastou em cada área' },
  pergunte: { title: 'Pergunte às leis', line: 'O que as leis de Valença dizem, artigo por artigo' },
  boletim: { title: 'Boletim Oficial explicado', line: 'O que saiu no diário da Prefeitura, em palavras simples' },
  leis: { title: 'Leis novas', line: 'As leis publicadas no Boletim Oficial' },
  instalar: { title: 'Use sem internet', line: 'Instale no celular, de graça e sem cadastro' },
};

/** "/farmacias/" -> "farmacias"; "/" -> "inicio"; pages without their own preview use the site's. */
export function previewKey(pathname: string, base: string): string {
  const path = pathname.replace(new RegExp(`^${base.replace(/\/$/, '')}`, 'i'), '').replace(/^\/|\/$/g, '');
  const key = path || 'inicio';
  return key in PAGE_PREVIEWS ? key : 'inicio';
}
