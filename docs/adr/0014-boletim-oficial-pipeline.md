# 0014. Boletim Oficial explicado: where the PDFs are and how they become pages

- Status: accepted (2026-12-03). Steps 1 and 2 are live; steps 3 and 4 are planned.

## Context
The Prefeitura publishes the Boletim Oficial as PDFs at `gestor.valenca.rj.gov.br/uploads/files/valenca/BO_<edição>.pdf`, listed on one portal page per year (index: `/page/92c714d1-.../boletins-oficiais`; 2026: `/page/10d11e2c-.../boletim-2026`). The year pages come ready in the HTML. Some files carry a suffix (`BO_21381_e5A3pcC.pdf`), so the list page, not a guessed URL, is the source of truth. On 2026-12-03 the latest edition listed was nº 2171, of 29/10/2026, while acts of November (for example the Educação PSS edital) were already on other portal pages.

A typical edition has 5 to 30 pages of acts with recognisable headings: LEI, DECRETO, PORTARIA, EXTRATO DE CONTRATO, EXTRATO DE DISPENSA, CONVÊNIO, EDITAL, ERRATA.

## Decision
1. **Discover (live).** The daily watcher reads the index and the current year page and opens a `vigia` issue for every new PDF or new year page.
2. **Extract (live).** `pipelines/boletim` (Python, uv, pdfplumber) turns each new edition into `data/boletim/<edição>.json` (contract: `site/src/schemas/boletim.ts`): number and date from the masthead, the PDF URL, and one entry per act with page, kind, title and, when the act is about a subject, a short subject and the amount. No AI. Details:
   - Pages have two columns. Words are regrouped by column around the gap found on each page; a centred title starts a new band.
   - Acts start at bold headings (LEI, DECRETO, PORTARIA, EXTRATO, INEXIGIBILIDADE, PROCESSO SELETIVO...). Kind comes from the title.
   - **No raw text is stored.** The Boletim names servants, contractors and candidates. Ordinances, personnel contracts and selection results keep only their title. Subjects stop before "denominada", "CNPJ", "responsável"; CPF and RG are masked, and the contract rejects anything shaped like a CPF.
   - Tests use excerpts of real editions with names replaced. Real editions are checked with the `preview` mode of the workflow, which prints only what would be stored.
   - Every day at 18:37 the workflow reads up to 10 editions not yet stored (newest first, so 2026 fills in over a few days), commits them as github-actions[bot] to the branch `boletim/novas-edicoes` and keeps one issue (label `boletim`) with a summary and a link to open the pull request. Opening the PR runs the full CI; merging publishes. `refresh` re-reads the pending editions when the extractor changes.
3. **Explain (after 2).** For each act, a model on GitHub Models (no cost, token only in Actions) writes a two-line plain summary and a topic (concurso, curso, saúde, obras, contratos, leis...). The summary is stored next to the raw text and always shown with a link to the PDF page. The job opens a pull request; nothing is published without review (ADR 0004).
4. **Connect.** Acts typed as concurso, processo seletivo, curso or event become draft opportunities or agenda items in the same pull request.

## Consequences
- The site will say clearly when the Boletim on the portal is behind (the date of the latest edition is shown on the page).
- Contracts and expenses (EXTRATO DE CONTRATO) are kept for the future "Para onde vai o dinheiro" feature.
- Personal data appears in the Boletim (names of servants in portarias). The site summarises acts by subject and does not index people's names.
