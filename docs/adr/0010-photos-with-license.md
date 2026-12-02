# 0010. Photos only with author and license

- Status: accepted (2026-12-02)

## Context
Real photos of Valença are what makes the site look like Valença and not like a template. Many good photos online belong to local photographers and portals, and some carry watermarks.

## Decision
- Every photo is registered in `data/photos.json` with `credit`, `license` (`own`, `permission`, `cc0`, `cc-by`, `cc-by-sa`, `public-domain`) and, unless it is the project's own, a `sourceUrl` where the license or permission can be checked. CI fails otherwise.
- The credit is always shown on the page.
- Watermarks are never removed or cropped out. A watermarked photo is used only with the author's permission, as published.
- Images are resized at build time (AVIF/WebP, several widths) so phones download small files.

## Consequences
The site can launch without photos (solid bands and typographic covers) and gain them as permissions arrive.

## Amendment (2026-12-02)
The maintainer chose to launch with two photos found reposted on Pinterest, author unknown, until she replaces them with her own. They use `license: "unverified"`, the page credit says "autor não identificado", and they are listed here as pending replacement: `valenca-vista-geral`, `praca-coreto`. Watermarked photos stay out.
