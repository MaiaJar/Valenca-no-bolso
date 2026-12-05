/**
 * Writes data/weather-alerts.json with the INMET alerts that cover Valença
 * (ADR 0034). Run every hour by the "Avisos do INMET" workflow, which can
 * reach the INMET's servers. The file changes only when the alerts change.
 */
import { writeFile } from 'node:fs/promises';
import { WeatherAlertsSchema } from '../site/src/schemas/weather-alerts.ts';
import { ALERTS_API, ALERTS_PAGE, valencaAlerts } from './inmet.ts';

async function get(): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(ALERTS_API, { headers: { 'User-Agent': 'valenca-no-bolso (github.com/MaiaJar/Valenca-no-bolso)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e) {
      if (attempt === 3) throw new Error(`${ALERTS_API}: ${e}`);
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
}

const now = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
}).format(new Date()).replace(' ', 'T');
const alerts = valencaAlerts((await get()) as Parameters<typeof valencaAlerts>[0], now);
const data = WeatherAlertsSchema.parse({
  schemaVersion: 1,
  source: { label: 'Avisos meteorológicos do INMET (Instituto Nacional de Meteorologia)', url: ALERTS_PAGE },
  alerts,
});
await writeFile(new URL('../data/weather-alerts.json', import.meta.url), JSON.stringify(data, null, 2) + '\n');
console.log(alerts.length ? alerts.map((a) => `${a.severity}: ${a.event}, ${a.start} a ${a.end}`).join('\n') : 'Nenhum aviso para Valença.');
