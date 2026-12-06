# 0039. Valença next to its neighbours

- Status: accepted (2026-12-05)

## Context
"Para onde vai o dinheiro" (ADR 0020) shows how much Valença spends and on what, but a number like "R$ 1.816 per person on health" means little alone. Every municipality sends the same annual report (DCA) to the Tesouro Nacional, with the same national classification of functions, so the numbers can be read side by side.

## Decision
- `scripts/fetch-neighbours.ts` reads the DCA (Anexo I-E, liquidated expenses, excluding intra-budget transfers) of Valença, Barra do Piraí, Vassouras and Rio das Flores, for the last year all of them delivered, with the same parser as Valença's own data (`fromDca`). Each IBGE code is checked against the entity name SICONFI returns, so a wrong code stops the run instead of showing another city.
- `data/finances-neighbours.json` (contract in `site/src/schemas/finances-neighbours.ts`) is refreshed by the monthly "Finanças" workflow with the other money data, through the same review issue.
- The money page shows a table per person: total, Saúde, Educação, Assistência Social, Urbanismo and Administração, Valença highlighted, with each city's population and a link to each DCA.
- The text says, neutrally, that smaller cities tend to spend more per person and that spending more or less does not by itself say a service is better. No ranking, no colours for good or bad.

## Consequences
- The neighbours were chosen by proximity (the Vale do Café cities around Valença). Adding one is a line in `NEIGHBOURS`.
