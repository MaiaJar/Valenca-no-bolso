/**
 * Data contract for the INMET weather alerts that cover Valença
 * (data/weather-alerts.json, ADR 0034). Written every hour by the "Avisos do
 * INMET" workflow (scripts/fetch-alerts.ts) from the INMET's open alerts API.
 */
import { z } from 'zod';

const text = z.string().trim().min(1);
const stamp = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/); // Brasília time, no zone

export const WeatherAlertsSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({ label: text, url: z.url({ protocol: /^https$/ }) }),
  alerts: z.array(
    z.object({
      id: z.number().int().positive(),
      event: text,
      severity: text,
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      risks: text.optional(),
      advice: text.optional(),
      start: stamp,
      end: stamp,
      url: z.url({ protocol: /^https$/ }),
    }),
  ),
});

export type WeatherAlerts = z.infer<typeof WeatherAlertsSchema>;
export type WeatherAlert = WeatherAlerts['alerts'][number];
