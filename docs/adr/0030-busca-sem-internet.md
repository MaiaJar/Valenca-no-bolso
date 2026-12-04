# 0030. Search without internet

- Status: accepted (2026-12-04)

## Context
The installed app (ADR 0025) opened the essential pages without internet, but the search did not: the service worker skipped every Pagefind file. Pagefind's index is small, but it has one excerpt file per page, and about 1,800 of the 1,821 pages are law articles.

## Decision
- The phone keeps, at install, what the search needs to run and to show every page except law articles: `pagefind.js`, its worker, the entry file, the meta index, the Portuguese language module, the index and filter chunks, the excerpts of the non-law pages, and the `/busca/` page. That is about 50 more files; everything kept at install is now about 2.4 MB.
- Law-article excerpts are saved as they come up in searches made online (up to 400 search files, oldest dropped first).
- The entry file names the current index, so it comes from the network when there is one and from the phone when not. Index and excerpt files have a hash in their names, so a saved copy never goes stale.
- Offline, results whose excerpt is not on the phone are left out and the status line says how many law articles were left out.

## Consequences
- A search made offline finds law articles but only shows those already seen online. Keeping all ~1 MB of law excerpts at install would fix that at the cost of ~1,800 extra downloads on the first visit; revisit if people ask for it.
