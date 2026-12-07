# 0064. Busca mais esperta

- Status: accepted (2026-12-07)

## Context
Pagefind forgives typos and matches words anywhere on a long page. In real use this gave wrong answers: "Loja cem" found the Saúde page because one laboratory there is called "Ultramed Cem", and "Academia" found the "Academia da Saúde" program when the person wanted a gym. Shops and private services are not on the site (ADR 0057 keeps private offices out), so those searches should lead to the map, not to a page that only shares a word.

## Decision
- A result counts as a real match only when every typed word (minus small words like "de", "em") is in one passage: the title with Pagefind's excerpt, or one section of the page. Words of 4+ letters also match their plural or small variations (`hasAllWords` in `site/src/lib/search-shortcuts.ts`). With real matches, the near misses are dropped.
- Searches with a commerce word (`COMMERCE_WORDS`: loja, academia, restaurante, padaria, salão, oficina...) and no shortcut show the Google Maps box first ("Procurando X?"), and only the pages that really mention the term below it.
- Every search without a shortcut that shows results ends with "Não era isso? Procurar X em Valença no Google Maps".
- City-rule words (calçada, som alto, muro, ambulante, multa...) are shortcuts to Pergunte às leis.

## Consequences
- A shop whose name is not in `COMMERCE_WORDS` still falls to the normal flow; the "Não era isso?" line covers it. The list grows as new searches show up.
