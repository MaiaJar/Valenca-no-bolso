# 0002. Git as the database

- Status: accepted (2026-12-02)

## Decision
Every published record is a JSON file under `data/`, one file per record (`data/opportunities/<slug>.json`).

## Consequences
- Full history, review through pull requests and rollback for free.
- Fine for thousands of small records. Large binaries (original PDFs) are not committed: we store the link and the extracted text.
- Derived formats (search index, SQL databases for spending data) are generated at build time, never edited by hand.
