# 0026. Illustrated header and new app icon

- Status: accepted (2026-12-04)

## Context
Gabriela made two illustrations of Valença (the church, the hills, coffee beans and the coffee flower): one framed, for the app icon, and one on a plain coffee-brown background, for the site. She wanted the green header band to become the hills of the illustration, growing to the sides, with the church and the coffee in the middle.

## Decision
- App icon: the framed illustration cropped inside its frame (the phone rounds the icon itself), quantized PNGs 192/512 and apple-touch 180; the maskable icon is the same full-bleed crop (the church stays inside the round safe zone). The small browser favicon stays the simple coffee bean, since details vanish at 16 to 32 px.
- Header: `public/header-art.webp` (the illustration with its brown background made transparent, 57 KB) in the centre of one wide SVG landscape built at build time by `site/src/lib/header-art.ts`. The olive hill, the dark green field and the six leaf stripes start behind the illustration at the heights and colours measured on its edge, then roll to both sides; the stripes fan out like rows of coffee on a hillside and fade in as they leave the leaf, so the seam does not show.
- `preserveAspectRatio="xMidYMax slice"` keeps the church in the middle and crops the sides on narrow screens; the header is 6.5rem tall on phones and 9.5rem from 48rem up. On phones the Menu and Buscar buttons show only their icons (labels stay for screen readers). The header background is the illustration's brown in both light and dark themes.
- The header art is kept on the phone with the essential pages (ADR 0025).

## Consequences
- The header is taller than the old green band on every page. If it feels heavy on inner pages, a shorter variant can be used there.
