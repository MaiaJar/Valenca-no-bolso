# Idea: city calendar (Agenda), "Stardew Valley style"

Status: first version live on 2026-12-02 at /agenda/calendario/ (three months from today; logic in site/src/lib/calendar.ts). A tap on a bar shows that item in a pop-up with its start and end; a tap on a day shows everything on that day (added 2026-12-07). Each month also keeps a text list under the grid, which is what screen readers use. Proposed by Gabriela on 2026-12-02.

## What it is
A monthly calendar of Valença, inspired by the town calendar in Stardew Valley:
- each day can show small symbols (for example a paper sheet for laws, calls and exams);
- clicking a day or an item opens its details: what it is, when it starts and ends, link to the page;
- **periods are thin colored bars** that run across the days they cover:
  - registration for an exam: a bar from the first to the last day of registration, in the exam color;
  - a course such as GameCraft: a bar in the course color;
  - a festival (Festa do Queijo, Festa da Glória): a bar for the whole festival;
- **open-ended periods use a dashed bar** (e.g. GameCraft: "until all places are taken", no end date);
- a **legend** in a corner of the calendar explains each color and line style.

## What the architecture already provides
- Opportunities have `kind`, `registration.opensAt` and `registration.closesAt`: enough for a bar.
- `closesAt: null` + `closesNote` marks an open-ended period -> dashed bar.
- `opensAt: null` means "already open, start date unclear" (GameCraft: the edital cites 01/10 and 05/10). The calendar must decide how to draw it (start at the first day shown, also dashed).

## What will be needed
- A new collection `data/agenda/` (events, festivals, campaigns) with its own contract: title, category, start, end (nullable), place, source.
- One category list shared by opportunities and agenda, each with a color and a symbol, used by the calendar and its legend.
- Colors must pass contrast checks and never be the only signal (legend + symbol + text in the details).
- Static generation: one page per month built from the data; interaction (open a day) in a small script.

## Sources to watch
- Prefeitura de Valença on Instagram (https://www.instagram.com/pmvalencarj/): publishes news and calendars (for example, meeting schedules).
  Instagram has no open API for this and automated scraping breaks its terms and breaks often, so posts from there enter by **manual curation**, always with the post link as source. Automated collection stays with the Boletim Oficial and the Prefeitura website.
