# 0028. Search excerpts without glued words

- Status: accepted (2026-12-04)

## Context
Astro writes HTML with no whitespace between tags. Pagefind reads the text exactly as the HTML has it, so the text of neighbouring elements reached the index and the search excerpts glued together: "postos192", "Gasto em 2025R$ 395,0 milhões", "P451Aliança - ValençaViação". Words glued this way can also stop a search from matching.

Pagefind already separates block elements (p, li, h2, div) and ends each one with a period. It does not do that for inline elements, nor for dt/dd and table cells.

## Decision
- `scripts/search-source.ts` copies the built pages to `site/.search-source/` and, in the copy only, puts a space where an inline element (or dt, dd, td, th, summary) ends and the next element starts. A space before a closing tag would cost Pagefind's period, so none goes there.
- Pagefind indexes that copy and writes its files to `site/dist/pagefind/` as before (`npm run search-index`, part of `npm run build`).
- The pages people see are not changed, so no gap can open between inline elements on screen.

## Consequences
- The build reads and writes every page one more time (about one second for 1,820 pages).
- The copy is a build product and is ignored by git.
