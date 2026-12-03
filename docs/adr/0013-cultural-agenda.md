# 0013. Cultural agenda from official programmes, festivals as yearly entries

- Status: accepted (2026-12-02)

## Decision
- Dated events live in `data/events/<slug>.json` (contract in `site/src/schemas/event.ts`). The first source is the Sesc RJ programme (`cultura.sescrio.org.br/programacao`), filtered to Teatro Sesc Rosinha de Valença. Each activity page lists every unit, date, time and price; only the Valença rows are kept.
- Summaries are short and written by us; the source text is never copied.
- Festivals that return every year live in `data/events-annual/`. They show the usual month and the last edition with its source. A date for the next edition appears only when a source confirms it.
- Independent events (hip hop, collectives) are left for later, with a rule still to be defined.
- The Sesc listing is paged (`?page=N`, about 60 pages, not sorted by unit), so it is read by the weekly review, not by the daily watcher.

## Consequences
- The page splits "this week" and "later" at build time; the daily deploy keeps it current.
- Last editions of festivals come from local press when no official page was found; they are labelled "notícia".
