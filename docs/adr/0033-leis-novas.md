# 0033. New laws enter "Pergunte às leis" every week

- Status: accepted (2026-12-05)

## Context
"Pergunte às leis" (ADR 0021) had the Lei Orgânica and the city's codes, picked by hand. Ordinary and complementary laws kept coming every week (157 ordinary and 8 complementary laws in 2026 by December) and none of them could be searched.

The Prefeitura lists every law of a year on a page per year, linked from its "Leis" page, each with the signed PDF as published in the Boletim Oficial. The Câmara's legislative system (SAPL) was checked too: its records stop in 2023 and have no texts, so it is not a source.

## Decision
- `boletim.year_laws` finds the year pages (from 2026 on) on the "Leis" page, lists the laws on each, and for each law not yet in `data/laws` reads the PDF: its date, its ementa (the summary under the number, without the "Ementa:" label and in sentence case when it was all capitals) and its articles.
- Articles are kept only in sequence (`max_jump` 1), so the articles of another law quoted by an amending law stay inside the article that quotes them. The Câmara's letterhead, the publication note and the closing ("Valença, ... de ...", the sanction and the signature) are dropped.
- Laws that only open budget credit ("crédito adicional/suplementar/especial") are left out: their articles are tables of budget codes. They are recorded in `data/law-skips.json` so they are not read again.
- Each law is `data/laws/lei-<n>-<year>.json` (or `lei-complementar-...`), with a new optional `law` block (kind, number, year, date) in the contract. The codes keep their order at the top; the laws of each year follow, newest first, in a list per year on the page.
- The workflow "Leis novas" runs every Monday, commits new laws to the branch `leis/novas` and keeps one open issue (label `leis`) with what was read; nothing is published until a person merges the pull request. `boletim.yml` gained `laws-new-preview` to print the result without committing.

## Consequences
- Each law adds a few article pages (about 800 pages for 2026); the search index grows accordingly. Law articles are not kept on the phone at install (ADR 0030), so this does not change what the app downloads.
- The parser depends on the year pages' links and the PDFs' layout. A law it cannot read is reported in the run and simply left for a person to look at.
- Laws of 2025 and earlier are not read: only the year pages from 2026 on. Changing `FIRST_YEAR` brings older years in.
