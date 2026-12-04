# 0024. Farmácia de plantão: the 2026 roster, transcribed and checked day by day

- Status: accepted (2026-12-04)

## Context
The pharmacy page said the 2026 roster was missing. On 04/12/2026 the Ouvidoria answered the information request with two scanned PDFs (weekday nights; Sundays and holidays), signed on 29/04/2026 for 01/05/2026 to 31/12/2026, and pointed to the portal page where the same tables are published ("Informações" > "Plantões de Farmácias").

## Decision
- `data/pharmacy-duty.json` (contract `site/src/schemas/pharmacy-duty.ts`) holds the 15 pharmacies, the weekday nights (21h to 8h) by date and the Sundays and holidays (8h to 21h, plus one pharmacy open 24 hours). Source: the portal page, which is public; the e-mail is not cited.
- The transcription was checked by coverage: every day of the period must be in exactly one of the two tables. The only gap is in the source itself: in August the night table gives the 12th to two pharmacies and leaves out the 13th. It is kept as written and the page says so.
- The page shows "hoje" in a large panel (built every night; a small script moves it to the visitor's date if the page is older), the next days by month with Sundays and holidays highlighted, and that before 8h the previous night's pharmacy is the one on duty. After 31/12/2026 the page says the table ended.
- The watcher follows the new portal page for the 2027 table.

## Consequences
- No phone numbers or full addresses, because the tables do not have them; only the street the table names when a chain has two stores.
