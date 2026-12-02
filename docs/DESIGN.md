# Design: "Valença em foto"

Source of truth for the visual identity. Tokens live in `site/src/styles/tokens.css` and `themes/*.css`.

## Reading of the site
Civic guide for people who live in Valença (young people, parents, public exam candidates). Pages are for **consulting**: find what is open, check if you can apply, see the next date. Intensity: variation medium, motion low, density medium.

## Decisions
- **Real photos of the city lead.** Home opens on a photo of Valença; opportunities can have a photo. Every photo has author and license (`data/photos.json`, ADR 0010). No photo, no fake: a solid dark band or a typographic cover in the theme colors.
- **Type:** Schibsted Grotesk (drawn for a news group) for titles and text. Contrast by size and weight (800 titles, 400 text). Scale 1.25 from 16px.
- **Color:** near-white and near-black surfaces; one blue for actions and links (sky and municipal flag, `#12457a`); ochre from the Cathedral trim (`#f2c14e`) only on dark, for status and numbers. Dark mode is its own palette.
- **Shape:** radius 4px (controls), 6px (cards), 12px (photos). No pills.
- **Status** is a stamp with text ("Inscrições abertas"), never color alone.
- **Motion:** state changes only (hover underline, focus). No entrance animations.
- **Themes per opportunity** override tokens only (ADR 0009). `gamer` (violet + lime) is used by GameCraft.

## Avoid (from the ui-humanizer audit, 2026-12-02)
Display serif on cream (the previous "Vale do Café" identity was dropped for this reason), label above every heading, last words of a title in another color, number rows without source, glass cards, pill buttons, decorative gradients. The only gradient allowed is the dark scrim at the bottom of photos, for text legibility.

## Photos wanted
At least 1600px wide, horizontal, daylight, no identifiable faces without consent: a wide view of the city (home), Praça XV and the Cathedral, the GameCraft building (Rua Benjamin Guimarães, 104), a municipal school.
