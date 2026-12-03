# 0014. Boletim Oficial explicado: where the PDFs are and how they become pages

- Status: proposed (2026-12-03). Step 1 is live; steps 2 to 4 are planned.

## Context
The Prefeitura publishes the Boletim Oficial as PDFs at `gestor.valenca.rj.gov.br/uploads/files/valenca/BO_<edição>.pdf`, listed on one portal page per year (index: `/page/92c714d1-.../boletins-oficiais`; 2026: `/page/10d11e2c-.../boletim-2026`). The year pages come ready in the HTML. Some files carry a suffix (`BO_21381_e5A3pcC.pdf`), so the list page, not a guessed URL, is the source of truth. On 2026-12-03 the latest edition listed was nº 2171, of 29/10/2026, while acts of November (for example the Educação PSS edital) were already on other portal pages.

A typical edition has 5 to 30 pages of acts with recognisable headings: LEI, DECRETO, PORTARIA, EXTRATO DE CONTRATO, EXTRATO DE DISPENSA, CONVÊNIO, EDITAL, ERRATA.

## Decision
1. **Discover (live).** The daily watcher reads the index and the current year page and opens a `vigia` issue for every new PDF or new year page.
2. **Extract (next).** A Python job (pdfplumber) turns each new edition into `data/boletim/<edição>.json`: number, date, source URL and a list of acts, each with its heading, type and raw text. No AI here; tests use real editions as fixtures.
3. **Explain (after 2).** For each act, a model on GitHub Models (no cost, token only in Actions) writes a two-line plain summary and a topic (concurso, curso, saúde, obras, contratos, leis...). The summary is stored next to the raw text and always shown with a link to the PDF page. The job opens a pull request; nothing is published without review (ADR 0004).
4. **Connect.** Acts typed as concurso, processo seletivo, curso or event become draft opportunities or agenda items in the same pull request.

## Consequences
- The site will say clearly when the Boletim on the portal is behind (the date of the latest edition is shown on the page).
- Contracts and expenses (EXTRATO DE CONTRATO) are kept for the future "Para onde vai o dinheiro" feature.
- Personal data appears in the Boletim (names of servants in portarias). The site summarises acts by subject and does not index people's names.
