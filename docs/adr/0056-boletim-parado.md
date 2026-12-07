# 0056. Saying when the Prefeitura stops adding editions

- Status: accepted (2026-12-07)

## Context
The Boletim Oficial usually comes out several times a week, but the Prefeitura's 2026 page stopped at nº 2171, of 29/10/2026. On 07/12/2026 it was 39 days without a new edition there, while acts of November (the Educação PSS edital, for example) were on other pages of the portal. The Boletim page said "Edição mais recente no portal" from the editions already merged, which is only true if every review pull request is merged on time, and it gave no hint that newer acts might exist elsewhere.

## Decision
- `boletim.cli source-status` reads the 2026 page and records the highest edition among the first three PDFs (stored editions are not downloaded again; new ones are read from the PDF masthead) in `data/boletim-source.json`, with the day it checked (contract in `site/src/schemas/boletim-source.ts`).
- A second job of the "Boletim Oficial" workflow runs it every day and commits the file straight to main when it changed. Like the INMET alerts (ADR 0034), it is a fact copied from the official page, not a summary, so it does not wait for review. It does not start a deploy: the nightly rebuild publishes it.
- The Boletim page shows the newest edition on the Prefeitura's page and the day it was checked. When the editions merged here are older, it says the newer ones are in review. After more than 14 days without a new edition (`QUIET_DAYS`), it shows a warning with the count of days up to the check, says newer acts may be on other pages of the portal or on the Prefeitura's social media, and links to "Como pedir informação à Prefeitura".
- The wording talks about the page, not about the Boletim itself: the site cannot know whether editions were printed and not uploaded.

## Consequences
- One small commit on main per day while the check runs, which also keeps the scheduled workflows from being turned off after 60 days without activity in the repository.
- The day count stops at the last check, so an old copy of the page on a phone never claims a longer silence than was seen.
- If the page changes its layout and no PDF is found, the command fails and the last file stays.
