# 0017. Site search with Pagefind

- Status: accepted (2026-12-03)

## Context
With the Boletim (800+ acts), guides, agenda, buses and pharmacies, people need to type a word and find it. The site is static, costs nothing and collects no visitor data (ADR 0001, 0005), so a search service is out.

## Decision
- Pagefind builds an index from the generated HTML after `astro build` (`npm run build`). The index is served with the site and the search runs in the visitor's browser; nothing typed leaves the device.
- Pages opt in with `data-pagefind-body` on `<main>` (BaseLayout `searchable`, on by default). Redirect pages, the 404 and the search page itself are left out.
- `/busca/` is our own small page on top of the Pagefind JavaScript API, styled with the site tokens; the header has a "Buscar" button. The query stays in the URL (`?q=`) so a search can be shared.
- The Boletim page gives each edition group an id, and opens the closed edition when a result points inside it.

## Consequences
- The index grows with the site but loads in small chunks, only when someone searches.
- Results are per page, with sub-results per heading; single Boletim acts are found through their edition group.
