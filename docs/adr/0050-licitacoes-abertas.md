# 0050. Purchases open for bids

- Status: accepted (2026-12-06)

## Context
Local businesses, MEIs included, rarely know in time what the Prefeitura and other public bodies in the city are buying. The Boletim prints the notices, but it reaches the portal weeks late, after most deadlines have passed. The Portal Nacional de Contratações Públicas (PNCP), where Lei 14.133/2021 requires public purchases to be published, has an open API that lists purchases still receiving proposals by municipality. A check on 2026-12-06 returned five for Valença: four of the Prefeitura, one of the Câmara and one of an Army unit in the city.

## Decision
- `scripts/fetch-tenders.ts` reads `contratacoes/proposta` for IBGE 3306107 every morning in the "Licitações abertas" workflow, keeps the purchases whose deadline has not passed and writes `data/licitacoes.json` (contract in `site/src/schemas/tenders.ts`). Like the weather alerts (ADR 0034), when the file changes it commits to main and starts the deploy without a review: a deadline is only useful while it is open. The workflow also runs when its own script changes on main, so the first list arrives right after this is merged.
- For each purchase: who buys (the Prefeitura and the Câmara by their plain names, other bodies by their official name), the object, modality, estimated value (called a ceiling when it is a registro de preços), deadline, status as the PNCP gives it (for example "Suspensa") and links to the PNCP page and to the system where proposals are sent. Object texts go through `cleanObject` (ADR 0022) so no person's name or document is kept.
- The page `/licitacoes/`, in the menu under "Trabalho e estudo", hides in the browser any purchase whose deadline passed after the build, and points to the PNCP search when nothing is open.
- If the API changes and no record has the expected fields, the run fails instead of publishing an empty list.

## Consequences
- The site depends on the PNCP being up in the morning; a failed run leaves yesterday's list, whose closed items are hidden by the page.
- Purchases a body did not publish on the PNCP do not appear.
