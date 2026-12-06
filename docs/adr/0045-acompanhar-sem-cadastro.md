# 0045. Following without an account (feeds)

- Status: accepted (2026-12-06)

## Context
People asked how to know when a new Boletim or a new opportunity comes out. E-mail alerts or push notifications would need a server and the visitor's contact, which the site does not collect (ADR 0007).

## Decision
- Two Atom feeds, built with the site:
  - `boletim/feed.xml`: the newest 30 editions, one entry each, with the acts grouped as on the page and a link to each act's page in the PDF. Acts about people are only counted, as on the page.
  - `oportunidades/feed.xml`: one entry per published opportunity, updated when its data is checked again.
- The Boletim and Oportunidades pages link their feed in the `<head>` (`rel="alternate"`, through a new `feed` prop of `BaseLayout`) and show "Acompanhar ... sem cadastro" with the address and a copy button.
- Each edition on the Boletim page now has an id (`#ed-2171`), so an entry opens that edition.
- `lib/feed.ts` writes the Atom XML; tested in `tests/feed.test.ts`.

## Consequences
- Following needs a feed reader app, which not everyone has; for them nothing changes.
- The feed is only as fresh as the last build, same as the pages.
