# 0046. Holidays, and buses on holidays

- Status: accepted (2026-12-06)

## Context
"Próximos ônibus" (ADR 0037) chose departures by weekday only. The DETRO timetables have a holiday column (the 8th day flag), but the site did not know which days are holidays, so on Christmas it showed Friday's buses. People also ask what is a holiday in Valença, and lists on the internet disagree.

## Decision
- `data/holidays.json` keeps each holiday as a rule (a fixed day, or days from Easter) with its official source:
  - national: the federal calendar published by the Ministério da Gestão (Portaria MGI nº 11.460/2025);
  - state (RJ): terça-feira de Carnaval (Lei 5.243/2008), São Jorge (Lei 5.198/2008), Corpus Christi (Lei 11.002/2025, upheld by the STF);
  - municipal: 15 de agosto, Nossa Senhora da Glória, as listed by the Tribunal de Justiça do RJ.
- 29 de setembro, the city's anniversary, appears as a holiday on some websites, but no law or official document confirming it was found, so it is left out and the page says so.
- Pontos facultativos are not included: they are decided each year by decree.
- `lib/holidays.ts` computes the dates (Easter by the Meeus/Jones/Butcher algorithm), tested against the 2026 official calendar and the known 2027 dates.
- New page `/feriados/` with this year and the next, the next holiday and the sources, linked in the menu under "Dia a dia na cidade".
- The bus panel gets the holidays of this year and the next. On a holiday it uses each line's holiday column and says "Hoje é feriado (Natal)".

## Consequences
- The municipal list rests on the TJRJ document until the municipal law is found; if it turns up, the source changes and 29/09 can be reviewed.
