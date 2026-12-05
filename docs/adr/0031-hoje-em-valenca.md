# 0031. "Hoje em Valença" and the saved neighbourhood

- Status: accepted (2026-12-05)

## Context
What people check most often is daily: which pharmacy is on duty tonight, whether the waste truck comes today, what is on at the theatre. Each answer lived on its own page, two clicks from the home page.

## Decision
- A panel at the top of the home page with three cards: the pharmacy on duty today, waste collection today for the visitor's place, and the next two theatre sessions.
- The site is rebuilt every night, so the build already knows "today". A small script moves the date, the pharmacy (from the next 45 days, embedded) and the sessions to the visitor's date when the page comes from the phone's cache on a later day.
- Waste collection depends on the place, so the visitor types a neighbourhood or street (suggestions from the official table) and the card says whether the truck comes today, and when it comes next if not.
- The chosen place is kept in the browser's `localStorage` under `vnb:bairro` and nowhere else: it is never sent, there is no account. The coleta page reads the same key, opens on that place and has a "Guardar como meu bairro" button on each place. The privacy page says so.

## Consequences
- The pharmacy card goes blank-ish ("veja a escala") if the page is more than 45 days old; the roster itself ends on 31/12/2026 and is replaced when the 2027 one is published.
- No data leaves the phone, so the site still has nothing to protect under the LGPD.
