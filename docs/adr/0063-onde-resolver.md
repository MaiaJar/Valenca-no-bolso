# 0063. Onde resolver

- Status: accepted (2026-12-07)

## Context
In the search test (ADR 0059), "RG", "CNH", "título de eleitor", "INSS", "carteira de trabalho", "SINE", "Procon", "Defensoria" and "cartório" found nothing useful. These services belong to the state and federal governments; most are now done online, and the in-person units, their addresses and hours are listed by each body when you book. Addresses copied from news go stale (the Detran post in Valença moved in 2022).

## Decision
- `data/where-to.json`, curated by hand: for each need, a short explanation and the official ways (online, by phone, in person, or a page of this site), with the official link. No local address is copied; the in-person way points to the official page that lists the unit.
- Each item carries the words people search for; the search shortcuts are built from them (`ALL_SHORTCUTS` in `site/src/lib/search-shortcuts.ts`), so adding an item to the file also makes it findable.
- `/onde-resolver/` shows the items with their ways, in the menu under "Dia a dia na cidade". The weekly link check (links.yml) covers the file.

## Consequences
- The page stays correct when units move, at the cost of one more tap to see the address.
- A body that changes its site breaks a link; the link check reports it.
