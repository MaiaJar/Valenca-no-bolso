# 0057. Fim de ano em Valença

- Status: accepted (2026-12-07)

## Context
Between Christmas and New Year people ask the same things: is it a holiday, which pharmacy is open, do the buses run, what is on in the city. The answers are already on the site, spread over five pages. The Boletim Oficial, where pontos facultativos are published, was not being updated on the Prefeitura's page (ADR 0056).

## Decision
- A page at `/fim-de-ano/` with the four days (24/12, 25/12, 31/12, 01/01). For each: whether it is a holiday (`data/holidays.json`), the pharmacy on duty (`data/pharmacy-duty.json`) and which bus timetable applies (holiday column on holidays, Sunday on Sundays). When a day is not a holiday, the page says a ponto facultativo would come out in the Boletim; it never guesses one.
- When the pharmacy roster does not cover a day (the 2026 roster ends on 31/12), the page says so and asks people to call first.
- The agenda part lists the sessions of `data/events` from 15/12 to 06/01 and points to the Natal Sesc and the Teatro Sesc Rosinha de Valença page, where the Christmas programme of each day is published.
- The season is chosen from the date (from July on, this year's; before, last year's), so the page needs no yearly edit. It is in the menu under "Cultura e lazer".

## Consequences
- No new data and no new automation: the page is as current as the data it reads.
- The Sesc Christmas programme for Valença is not transcribed: the Sesc page loads it with JavaScript and the weekly review reads it like the rest of the Sesc listing (ADR 0013).
