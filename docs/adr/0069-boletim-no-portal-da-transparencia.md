# 0069. Boletim moved to the transparency portal

- Status: accepted (2026-12-14)

## Context
The Prefeitura's 2026 Boletim page stopped at nº 2171, of 29/10/2026 (ADR 0056). Asked through the Ouvidoria on 14/12/2026, the Prefeitura answered the same day that the Boletim is now published on the transparency portal, under "Boletins Oficiais do Município": https://portaltransparencia.valenca.rj.gov.br/?serv=3477.

That page loads its list with JavaScript. The HTML has no edition, PDF link or API address, so the collector (`boletim.cli discover` and `source-status`) cannot read it the way it reads the 2026 page.

## Decision
- Now: the warning on the Boletim page (ADR 0056) names the new place and links to it, instead of saying that newer acts "may be on other pages". The URL lives in one constant, `TRANSPARENCY_BOLETIM_URL` in `site/src/lib/boletim.ts`.
- `source-status` keeps reading the 2026 page. It still tells the truth about that page, and its daily commit keeps the scheduled workflows alive.
- Next: open the portal in a browser, find the request that brings the list of editions (network tab), and only then write a reader for it, with tests on a saved response. No guessing of endpoints.

## Consequences
- Visitors are sent to the right place today, while the site still summarizes only up to nº 2171.
- Until the reader exists, editions from November 2026 on are not summarized, classified or searchable here.
