# 0011. Daily watcher opens issues; weekly review opens pull requests

- Status: accepted (2026-12-02)

## Context
Keeping the guides alive means reading the same official pages again and again: the Prefeitura's "Concursos e Processos Seletivos" page, its news, and the exam board's documents. The maintainer works alone and the project has no budget.

## Decision
Two layers, both inside the rules of ADR 0004 (automation never publishes):

1. **Daily watcher** (`watch/watch.py`, workflow `watch.yml`, 18:07 in Brasília). Plain Python with no dependencies except Playwright for pages built in the browser. It reads `watch/sources.json`, compares links with every URL already written in issues labelled `vigia`, and opens one issue with what is new. Items whose title suggests an opportunity are highlighted. It never touches `data/` or the site. Free on GitHub Actions.
2. **Weekly review** (a scheduled Claude task owned by the maintainer, outside this repository). It reads the open `vigia` issues and the sources, checks each item against the official document and, when something deserves a guide or an update, opens a pull request with the JSON. The maintainer reviews and merges.

The state of the watcher is the issues themselves: no state file, no commits from the bot, and the history is readable by people.

## Consequences
- The site does not depend on the weekly review: if it stops, the daily issues keep arriving and the maintainer can do the review by hand.
- The watcher only knows that a link appeared, not what it means. Expect noise from the news page; the highlight is a hint, not a filter.
- Official sites change layout. A source with zero links is reported in the issue and as a workflow warning; the job fails only if every source fails, so GitHub e-mails the maintainer.
- The exam board's page (Quadrix) answers 403 to automated readers. The watcher does not try to get around it; the weekly review checks that page.
- The Prefeitura portal builds the news list in the browser (Next.js), hence Playwright for that one source. The watcher uses only public pages, with a User-Agent that names the project, once a day.
- Scheduled workflows stop after 60 days without repository activity (see deploy.yml). The weekly pull requests count as activity.
