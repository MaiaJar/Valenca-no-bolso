# 0047. What each act of the Boletim means

- Status: accepted (2026-12-06)

## Context
The Boletim page sorts acts by subject, but the titles use legal words: decreto, portaria, crédito adicional suplementar, inexigibilidade, ata de registro de preços. Inexigibilidade alone appears in about 140 acts, most of them show bookings, and readers cannot tell whether that is normal.

## Decision
- New page `/boletim/o-que-e/` with 16 terms in three groups (laws and rules, exams and selections, purchases and contracts). Each term has a short plain-language explanation written by us, how it shows up in the Boletim, and its legal base: the Lei Orgânica on this site (arts. 36, 37, 69 and 94), Lei 14.133/2021 (licitações) and Lei 4.320/1964 (créditos adicionais) on planalto.gov.br.
- The texts explain without judging: they say what each act is and what the law requires (for example, that an inexigibilidade must justify the choice and the price), not whether a given act was right.
- Linked from the Boletim's introduction and next to the filter. Not linked inside each edition, to keep the Boletim page from growing (it is already the heaviest page, ADR 0041).
- Terms live in `lib/act-glossary.ts`, each with a stable anchor (`#decreto`, `#inexigibilidade`).

## Consequences
- The page states the general rule; the text of each act still prevails, and the page says so.
