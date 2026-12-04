# 0019. Coleta de lixo: transcribed from the Prefeitura's images

- Status: accepted (2026-12-03)

## Context
People want to know which day the truck passes on their street. The Prefeitura's "Coleta de Lixo" page links to one page per weekday, and each of those holds only images (one or more per shift: manhã, tarde, noite, distritos). There is no text, PDF or spreadsheet, and the images carry no date. The workspace cannot reach the portal directly, so the images were fetched by the `tools` workflow (`tools/page_images.py`) and the run was deleted afterwards.

## Decision
- `data/waste-collection.json` (contract `site/src/schemas/waste.ts`) holds the schedule by day and shift, transcribed by hand and read back against the images.
- Names are kept as the Prefeitura wrote them; only abbreviations are spelled out (R. to Rua, Jd to Jardim, São J to São José). Duplicates inside one shift are removed.
- The page leads with a search by place (the question people actually have), then the whole week by day, with today open.
- Only the shift is shown, never an invented time. Sunday says "a partir das 8h" because the image says so.
- The source link and the day it was checked are on the page, with a note that the images have no date.

## Consequences
- The watcher does not see changes inside images. When the Prefeitura changes the day pages (new image file names), the schedule must be read again with the same tool.
- A future step can add the day pages to the watcher in "links" mode so a new image file raises an issue.
