# 0037. "Próximos ônibus"

- Status: accepted (2026-12-05)

## Context
The bus page shows each line's full timetable, grouped by origin and days. To answer the everyday question ("what is the next bus from here?") a person had to find the right line, the right origin, the right days and then scan the times.

## Decision
- A panel at the top of the bus page: "Saindo de" (Valença and the districts first, then the other origins) and the next six departures of every line from there, soonest first, with "em X min", the line number and where it goes. Each item links to the line, which opens its table.
- When nothing is left today, it shows the first departures of the next day that has any.
- It uses the same data as the tables below: DETRO-RJ lines (times put in 24h format as on the page, ADR 0012) and the municipal lines from the Rodoviária timetable, marked "quadro da rodoviária" while the Prefeitura has not confirmed them (ADR 0015).
- Holidays are not known, so the weekday rules apply and the panel says timetables may change on holidays.
- Computed in the browser and refreshed every minute; the chosen origin is kept only in this browser (`vnb:origem`). Without JavaScript the panel is not shown. Logic in `site/src/lib/bus-next.ts`, tested.
