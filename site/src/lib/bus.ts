/** Helpers to show bus timetables. Pure functions, unit tested. */
const DAY_NAMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

/** "11111000" -> "Segunda a sexta"; the 8th flag is holidays. */
export function daysLabel(days: string): string {
  const on = [...days.slice(0, 7)].map((c, i) => (c === '1' ? i : -1)).filter((i) => i >= 0);
  const holiday = days[7] === '1';
  if (on.length === 7) return holiday ? 'Todos os dias, inclusive feriados' : 'Todos os dias, exceto feriados';
  const parts: string[] = [];
  for (let i = 0; i < on.length; ) {
    let j = i;
    while (j + 1 < on.length && on[j + 1] === on[j] + 1) j++;
    const run = on.slice(i, j + 1);
    if (run.length >= 3) parts.push(`${DAY_NAMES[run[0]]} a ${DAY_NAMES[run[run.length - 1]]}`);
    else parts.push(...run.map((d) => DAY_NAMES[d]));
    i = j + 1;
  }
  if (holiday) parts.push('feriados');
  const label = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : parts[0] ?? '';
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * Times that break the increasing order of the list, e.g. 12:50 followed by
 * 02:10. In the DETRO pages this usually means an afternoon time written
 * without the 24h format. We show the time as published and flag it.
 */
export function outOfOrder(times: string[]): Set<number> {
  const flagged = new Set<number>();
  let max = '';
  times.forEach((t, i) => {
    if (max && t < max) flagged.add(i);
    else max = t;
  });
  return flagged;
}

export interface ShownTime {
  /** Time to show, in 24h format. */
  time: string;
  /** Time as the source writes it, when it differs from `time`. */
  source?: string;
}

/**
 * The DETRO pages write some afternoon times in 12h format (…11:50, 12:50,
 * 02:10, 03:10…). A time that breaks the order is read as afternoon (+12h)
 * when that puts it back in order; the original stays attached so the page
 * can show it. Times that still do not fit are left as published.
 */
export function inTwentyFourHours(times: string[]): ShownTime[] {
  let max = '';
  return times.map((t) => {
    if (!max || t >= max) {
      max = t;
      return { time: t };
    }
    const [h, m] = t.split(':').map(Number);
    const afternoon = `${String(h + 12).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    if (h < 12 && afternoon >= max) {
      max = afternoon;
      return { time: afternoon, source: t };
    }
    return { time: t, source: t };
  });
}

export function formatPrice(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export const areaLabel: Record<string, string> = {
  valenca: 'Valença e outras cidades',
  conservatoria: 'Conservatória',
  'barao-de-juparana': 'Barão de Juparanã',
  'santa-isabel-do-rio-preto': 'Santa Isabel do Rio Preto',
};
