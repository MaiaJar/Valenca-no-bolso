# 0020. Para onde vai o dinheiro: spending by function from SICONFI

- Status: accepted (2026-12-03)

## Context
People want to know where the Prefeitura's money goes. Every municipality must send its accounts to the Tesouro Nacional, which publishes them in SICONFI with a free, open JSON API (no key). Valença (IBGE 3306107) delivered the DCA (annual accounts) for 2024 and 2025 and the RREO (bimonthly report) up to the 4th bimester of 2026. The workspace cannot reach the API; GitHub runners can.

## Decision
- Source: SICONFI only, the official consolidated report sent by the Prefeitura itself. No scraping of the municipal transparency portal for now.
- Measure: **despesa liquidada**, excluding intra-budget transfers, by function and subfunction. DCA Anexo I-E for closed years, RREO Anexo 02 ("até o bimestre") for the current year. The RREO has no codes, so functions are told from subfunctions by the 28 names of Portaria MOG 42/1999.
- `scripts/siconfi.ts` (pure, tested with real responses in `tests/fixtures`) and `scripts/fetch-finances.ts` write `data/finances.json` (contract `site/src/schemas/finances.ts`, which checks that functions add up to the total).
- The `Finanças` workflow runs monthly; a new report goes to the branch `financas/atualizacao` and a `financas` issue, like the Boletim. Nothing is published without review.
- The page `/dinheiro/` is descriptive: last closed year with share, value per inhabitant (population reported by the Tesouro) and change from the year before, then the current year so far. No rankings against other cities and no verdicts. A partial year is never compared with a full one.

## Consequences
- Numbers are as reported by the Prefeitura; the page says so and links each report.
- Next steps: revenue ("de onde vem"), and the constitutional minimums for health and education (RREO Anexos 12 and 8, not returned for 2026 yet).
