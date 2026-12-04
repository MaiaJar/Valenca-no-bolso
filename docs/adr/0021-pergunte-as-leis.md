# 0021. Pergunte às leis: the city's laws, article by article, searchable

- Status: accepted (2026-12-03). Decides ADR 0008 for now.

## Context
People want to know what the city's laws say about everyday things (calçada, barulho, IPTU, árvores, obras). The Prefeitura publishes consolidated PDFs on its Legislação pages ("Leis" and "Códigos"), on gestor.valenca.rj.gov.br. The old wp-content links answer 404 since the portal moved. ADR 0008 left open whether to answer with live AI (needs a server holding a key) or search only.

## Decision
- Phase 1 (this ADR): search only, plus answers to common questions written in CI and reviewed by Gabriela before publishing (a later step). No AI runs at request time; every result is the article itself with a link to the official PDF page. Phase 2, a live chat over the same articles, stays planned for when the site has more visitors.
- Corpus: Lei Orgânica (compiled text of 19/04/2024) and its Emendas 28/2024 and 29/2025 as separate texts, Código de Posturas (LC 280/2024), Código Tributário (LC 279/2024, compiled 20/08/2026), Código Ambiental (Lei 2.778/2014, compiled) and Código de Obras (2013). Listed in `pipelines/boletim/boletim/laws.py`.
- The Boletim pipeline package reads them (`cli laws`), reusing its PDF reader in one-column mode, and splits by article: numbering must go up by at most 40 to count as a new article, so articles quoted inside others stay where they are; headings (Livro, Título, Capítulo, Seção) are kept as the article's path; repeated page headers and signatures are dropped.
- `data/laws/<slug>.json` (contract `site/src/schemas/law.ts`). Each article gets its own page, `/pergunte/<lei>/<art-n>/`, so Pagefind ranks articles, not whole laws, and every article has a link people can share. The full-law page is not indexed.
- The watcher follows the "Códigos" and "Leis" pages; a new PDF opens an issue, and the `laws` mode of the Boletim workflow reads the texts again into the branch `leis/atualizacao` for review.

## Consequences
- Search is by words, not meaning: "churrasco" will not find "fogo". The reviewed common questions cover the gap until Phase 2.
- The page says it is not legal advice and that articles can depend on others.
- Texts are exactly as in the PDFs, including the source's own gaps (the Código de Posturas jumps from Art. 163 to 167).
