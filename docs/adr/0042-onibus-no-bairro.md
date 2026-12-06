# 0042. Buses on the place pages

- Status: accepted (2026-12-06)

## Context
The place pages (ADR 0038) and "Próximos ônibus" (ADR 0037) came out together, and the natural next step was to show, on each place page, the lines that pass there. The official timetables (DETRO-RJ, and the bus station board for the municipal line) list where each line starts and some fare sections, but no stops. Fare sections name places along the road, and some share a name with places in Valença without being the same place (Santa Terezinha on the Barra do Piraí road, for one).

## Decision
- A place page shows "Ônibus saindo de <place>" only when the place is a departure point in the timetables, matched by name with accents and case ignored. Today that is Conservatória, Barão de Juparanã and Parapeúna.
- It is the same panel as on the bus page (`BusNext`), with the departure point fixed: no picker and nothing saved in the browser. Each departure links to its line table on the bus page.
- Fare sections are not used to place a line in a neighbourhood. Every other place page keeps its link to "Próximos ônibus".
- Building the list of trips moved to `buildTrips` in `lib/bus-next.ts`, used by both pages.

## Consequences
- Urban neighbourhoods get no bus panel until an official source publishes stops or municipal routes. The request for the municipal timetables (answer due 22/12/2026) may bring that.
