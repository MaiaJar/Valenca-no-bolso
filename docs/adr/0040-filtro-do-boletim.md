# 0040. Filtering the Boletim by kind of act and month

- Status: accepted (2026-12-05)

## Context
The Boletim page lists 70 editions and more than 1.500 acts, edition by edition. Someone looking for "the decrees of July" or "the contracts of last month" had to open edition after edition.

## Decision
- Two selects above "Edição por edição": kind of act (the same groups the page already uses, from `KIND_GROUPS`) and month (only months that have editions, from `editionMonths`). Both are built at build time from the data.
- The filter runs in the browser over the HTML that is already there: it hides editions and groups that do not match and opens the matching editions when a kind is chosen. A status line, read by screen readers, says how many editions and acts are left.
- The choice goes in the address (`?tipo=normas&mes=2026-07`) so a filtered list can be shared or saved. Nothing is stored and nothing leaves the phone.
- Without JavaScript the form stays hidden and the page is the same as before. A link into an edition that the filter hides clears the filter first.

## Consequences
- No new data and no new page; the Boletim pipeline is untouched.
- The per-edition act count in each summary stays the edition total, while the status line gives the filtered count.
