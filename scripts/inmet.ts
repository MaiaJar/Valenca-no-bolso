/** Turns the INMET alerts API answer into Valença's alerts (ADR 0034). Tested in tests/inmet.test.ts. */
import type { WeatherAlert } from '../site/src/schemas/weather-alerts.ts';

export const VALENCA_GEOCODE = '3306107';
export const ALERTS_API = 'https://apiprevmet3.inmet.gov.br/avisos/ativos';
export const ALERTS_PAGE = 'https://alertas2.inmet.gov.br';

export interface RawAlert {
  id_aviso: number;
  descricao?: string;
  severidade?: string;
  aviso_cor?: string;
  riscos?: string | string[];
  instrucoes?: string | string[];
  inicio?: string; // "2026-12-04 09:35"
  fim?: string;
  data_inicio?: string; // "2026-12-05T00:00:00.000Z"
  hora_inicio?: string; // "00:01"
  data_fim?: string;
  hora_fim?: string;
  geocodes?: string;
  encerrado?: boolean;
}

/** "2026-12-04 09:35", or the date and time fields, as "2026-12-04T09:35". */
function stamp(joined: string | undefined, date: string | undefined, time: string | undefined): string | null {
  const m = joined?.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
  if (m) return `${m[1]}T${m[2]}`;
  if (date && time && /^\d{4}-\d{2}-\d{2}/.test(date) && /^\d{2}:\d{2}/.test(time)) return `${date.slice(0, 10)}T${time.slice(0, 5)}`;
  return null;
}

/** Text fields sometimes come as a list of sentences. */
const clean = (t: unknown): string | undefined => {
  const s = Array.isArray(t) ? t.filter((x) => typeof x === 'string').join(' ') : typeof t === 'string' ? t : '';
  return s.replace(/\s+/g, ' ').trim() || undefined;
};

/** Alerts that name Valença, still open at `now` (Brasília time), one per INMET alert, soonest first. */
export function valencaAlerts(raw: { hoje?: RawAlert[]; futuro?: RawAlert[] }, now: string): WeatherAlert[] {
  const all = [...(raw.hoje ?? []), ...(raw.futuro ?? [])];
  const seen = new Map<number, WeatherAlert>();
  for (const a of all) {
    if (a.encerrado) continue;
    if (!String(a.geocodes ?? '').split(',').map((g) => g.trim()).includes(VALENCA_GEOCODE)) continue;
    const start = stamp(a.inicio, a.data_inicio, a.hora_inicio);
    const end = stamp(a.fim, a.data_fim, a.hora_fim);
    if (!start || !end || end <= now) continue;
    if (!clean(a.descricao) || !clean(a.severidade)) continue;
    seen.set(a.id_aviso, {
      id: a.id_aviso,
      event: clean(a.descricao)!,
      severity: clean(a.severidade)!,
      color: /^#[0-9a-fA-F]{6}$/.test(a.aviso_cor ?? '') ? a.aviso_cor! : '#FFFE00',
      ...(clean(a.riscos) ? { risks: clean(a.riscos) } : {}),
      ...(clean(a.instrucoes) ? { advice: clean(a.instrucoes) } : {}),
      start,
      end,
      url: `${ALERTS_PAGE}/${a.id_aviso}`,
    });
  }
  return [...seen.values()].sort((x, y) => x.start.localeCompare(y.start) || x.id - y.id);
}
