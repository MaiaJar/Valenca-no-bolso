# 0022. Dinheiro nos distritos: contracts that name a district, from the PNCP

- Status: accepted (2026-12-04)

## Context
Gabriela asked to show how much goes to each district. The LOA 2026 and the PPA 2026-2029 of Valença have no split by place: the only line about districts is "2432 - Manutenção das subprefeituras municipais", for all of them together. SICONFI (ADR 0020) splits by function, not by place.

## Decision
- Show what official data allows: the contracts of the Prefeitura whose text names a district (Barão de Juparanã, Conservatória, Parapeúna, Pentagna, Santa Isabel do Rio Preto), from the open API of the Portal Nacional de Contratações Públicas (PNCP), from January 1st of last year to today.
- Say plainly that this is a part of the spending, with its share of the value of all contracts in the period, and that a request under the Lei de Acesso à Informação asked the Prefeitura for spending per district.
- Supplier names are not stored. The contract text is cut before "denominada", "CNPJ", "CPF" or "representada", because MEI suppliers are named after their owners; the contract checks that none of these words is left. Each contract links to its PNCP page.
- `scripts/pncp.ts` (pure, tested with real rows) and `scripts/fetch-contracts.ts` write `data/district-contracts.json`; the monthly `Finanças` workflow runs it with the SICONFI read, retries slow pages and fails rather than publishing a partial list.

## Consequences
- Contracts that do not write the district name (most of them) are not counted. A contract that names two districts counts in both.
- If the Prefeitura answers the LAI request with spending per district, that data replaces or complements this list.
