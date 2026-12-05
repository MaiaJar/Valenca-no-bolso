# 0032. "Achou um erro?" on every page

- Status: accepted (2026-12-05)

## Context
Every fact on the site comes from an official source, but sources change and transcriptions can slip. The correction form existed only on opportunity pages and on "Quem faz", so a reader who spotted a wrong pharmacy or bus time had to go looking for it.

## Decision
- At the end of every searchable page, a short note with two ways to report: the GitHub correction form with the page title and address already filled in, and a message on Instagram for people without a GitHub account. Both channels were already published on "Quem faz".
- Left out of redirects, the 404, the offline page and the search page, and out of the search index (`data-pagefind-ignore`).
- No e-mail address is published on the site; that stays a choice for the author.

## Consequences
- Opportunity pages show the report link twice (their notice and the page end); acceptable, both lead to the same form.
