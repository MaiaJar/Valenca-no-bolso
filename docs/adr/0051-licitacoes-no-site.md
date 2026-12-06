# 0051. Open purchases across the site

- Status: accepted (2026-12-06)

## Context
"Licitações abertas" (ADR 0050) lived on its own page. The rest of the site already has three ways to bring dates and news to people: "Pôr na agenda" (ADR 0044), feeds (ADR 0045) and "Novidades no site" (ADR 0048).

## Decision
- Each open purchase gets "Pôr na agenda" for its proposal deadline, as a timed item with a reminder the day before (a new optional `alarm` in `CalendarItem`). One `.ics` per purchase at `/licitacoes/<id>.ics`.
- `licitacoes/feed.xml`: one entry per open purchase, linked from the page head and with "Acompanhar as licitações sem cadastro".
- "Novidades no site" lists purchases whose proposal period started in the last 7 days and that are still open on the visitor's clock. The start of the proposal period is used because the purchases all live in one file, so the file's first commit does not date them.
- All of it is rebuilt whenever the daily workflow changes `data/licitacoes.json`.

## Consequences
- A deadline already in someone's calendar does not move if the PNCP changes it; the description says it can change and links to the notice.
