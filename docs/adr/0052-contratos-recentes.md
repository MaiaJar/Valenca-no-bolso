# 0052. Recent contracts of the Prefeitura

- Status: accepted (2026-12-06)

## Context
"Licitações abertas" (ADR 0050) shows what is going to be bought. The other half, what was contracted, is already read every month: `scripts/fetch-contracts.ts` downloads every Prefeitura contract published on the PNCP since January of last year for the district contracts (ADR 0022), and then keeps only those that name a district.

## Decision
- The same run also writes `data/contratos-recentes.json` (contract in `site/src/schemas/recent-contracts.ts`): the contracts signed since the first day of the previous month. A run on the 5th covers the whole last month and the days since.
- It goes through the "Finanças" workflow and its review issue, like the other money data; contracts are not urgent like a bid deadline.
- New page `/contratos/`, in the menu under "Prefeitura e contas" and linked from the bids page: total, then month by month each contract's object, value, signing date, kind and the PNCP link.
- No supplier names, as in ADR 0022: some suppliers are people (MEI), and the PNCP page has the full record. Objects go through `cleanObject`, and the contract refuses an object that still has CNPJ, CPF or "denominada".
- The page says the value is the contract's total, possibly paid over months or years, not money already spent.

## Consequences
- Until the first run after this change the page says the list has not been read yet.
- Amendments (termos aditivos) and other bodies' contracts are not included.
