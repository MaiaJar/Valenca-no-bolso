# 0034. INMET weather alerts on the home page

- Status: accepted (2026-12-05)

## Context
Heavy rain is the most common emergency in Valença in summer. The INMET (Instituto Nacional de Meteorologia) publishes its alerts as open data: `https://apiprevmet3.inmet.gov.br/avisos/ativos` lists every open alert with its event, severity (Perigo potencial, Perigo, Grande perigo), colour, risks, advice, period and the IBGE codes of the municipalities it covers.

## Decision
- `scripts/fetch-alerts.ts` keeps the open alerts whose `geocodes` include Valença (3306107) and whose end is still ahead, and writes `data/weather-alerts.json` (contract in `site/src/schemas/weather-alerts.ts`). The wording is the INMET's own; nothing is summarised or rewritten.
- The workflow "Avisos do INMET" runs every hour. When the file changes, it commits straight to main and dispatches the deploy. This is the one dataset that does not wait for a person's review: an alert is only useful on time, and it is copied word for word from the official source.
- The home page shows each alert above "Hoje em Valença", with the period, risks, advice, a link to the alert on the INMET site and the emergency numbers (Defesa Civil 199, Bombeiros 193). A script hides an alert whose end has passed when the page is an older copy from the phone.
- The visitor's browser never calls the INMET: the data comes with the page, so the privacy promise holds.

## Consequences
- An alert can reach the site up to about an hour plus the deploy time (a few minutes) after the INMET publishes it.
- Wide "Perigo potencial" alerts are frequent in summer; they are shown as the INMET classifies them, with the severity label in the INMET's colour so the reader can tell them apart.
- If the API changes shape, the run fails and the last published alerts stay until their end passes.
