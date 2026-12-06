# 0048. "Novidades no site" on the home page

- Status: accepted (2026-12-06)

## Context
People who come back to the site cannot tell what changed since their last visit. The data has no "added on" date: `verifiedAt` and `checkedAt` change whenever something is checked again, and the Boletim's own dates are weeks behind.

## Decision
- The date a data file first entered the repository is its "added" date. `scripts/added-dates.ts` reads it from git history in one `git log --diff-filter=A` and writes `site/.generated/added.json` (not committed) before the Astro build. The deploy job checks out the full history (`fetch-depth: 0`); with a shallow clone the file is empty and the strip stays hidden, instead of calling everything new.
- A strip "Novidades no site nesta semana" on the home page, after "Hoje em Valença": new agenda events that are still to happen, new opportunities, new Boletim editions (count and range) and new laws to look up.
- The 7-day window is counted in the browser, on the visitor's date in Valença, so a page built days ago does not present old items as new. Without JavaScript, or with nothing new, the strip does not appear.
- `lib/news.ts` builds the lists; tested with `parseAdds` in `tests/news.test.ts`.

## Consequences
- Data that arrives in bulk (a backlog of editions) shows as one line with a count, not as dozens of items.
- A file renamed or recreated counts from its first add.
