# 0012. Bus timetables come from DETRO-RJ only

- Status: accepted (2026-12-02)

## Context
People from the districts work in Valença and need bus times. Several commercial sites (onibus.online and others) list timetables, but they do not say where the data comes from, show ads and give no terms for reuse.

## Decision
- The "Ônibus" page lists only intermunicipal lines, copied from the public line pages of DETRO-RJ (`detro.rj.gov.br/regulares-tarifas-itinerario?linha=<id>`), one file per line in `data/bus/`, contract in `site/src/schemas/bus.ts`.
- Times are kept as the source publishes them, in its order. When a list goes back in time (12:50 then 02:10), the page marks those times as "may be afternoon" instead of correcting them.
- Municipal lines (districts and neighbourhoods to the city centre) stay out until the Prefeitura publishes an official timetable. The page says so.
- The weekly review compares each file with its DETRO page and opens a pull request when something changed.

## Consequences
- The most used trips for district residents (district to centre) are not covered yet; that depends on the Prefeitura.
- Fares on the DETRO page arrive in the streamed part of the page, so an automated reader must parse that payload, not only the HTML tables.
