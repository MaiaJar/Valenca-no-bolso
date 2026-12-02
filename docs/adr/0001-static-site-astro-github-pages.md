# 0001. Static site with Astro on GitHub Pages

- Status: accepted (2026-12-02)

## Context
The project is maintained by one person, must cost nothing, and must never be shut down for inactivity (a free Supabase project was lost that way before).

## Decision
Generate a fully static site with Astro and host it on GitHub Pages, deployed by GitHub Actions.

## Consequences
- No server, no database to keep alive. Pages are files served by a CDN, so traffic does not change the cost.
- Astro validates the data at build time and ships almost no JavaScript by default (good for low-end phones).
- Anything that needs a secret at request time (an AI chat) cannot live in the site itself. See ADR 0008.
- Exit plan: the output is a folder of files, so it can move to Cloudflare Pages or Netlify without code changes.
