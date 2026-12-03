# Design: "Valença em foto"

Source of truth for the visual identity. Tokens live in `site/src/styles/tokens.css` and `themes/*.css`.

## Reading of the site
Civic guide for people who live in Valença (young people, parents, public exam candidates). Pages are for **consulting**: find what is open, check if you can apply, see the next date. Intensity: variation medium, motion low, density medium.

## Decisions
- **Real photos of the city lead.** Home opens on a photo of Valença; opportunities can have a photo. Every photo has author and license (`data/photos.json`, ADR 0010). No photo, no fake: a solid dark band or a typographic cover in the theme colors.
- **Type:** Schibsted Grotesk (drawn for a news group) for titles and text. Contrast by size and weight (800 titles, 400 text). Scale 1.25 from 16px.
- **Color, light ("Cafezal", 2026-12-03, chosen by the maintainer):** white page, coffee ink `#2b1a12`, cafezal green `#2e5e3e` for links and the header and footer band, coffee-cherry red `#a8322b` for dates and small accents, cream `#f6efe4` for side panels. Decoration comes from the coffee farm and stays light: a row of cherries (dotted red edge) under the green band and a row of plants (dotted green rule) above section titles. Same type (Schibsted Grotesk), no serif on cream: that was the reason the first "Vale do Café" identity was dropped. Tokens: `--band-*`, `--rule`, `--panel-radius`.
- **Color, dark (2026-12-03):** the same idea at night: very dark coffee surfaces (`#1a110c`, panels `#261a12`), cream ink, light green links (`#9fd0a8`), gold for dates and numbers (`#e3b04b`), a deep green band (`#1f3b28`) with the cherry row and light green dotted rules.
- **Shape:** radius 4px (controls), 6px (cards), 12px (photos). No pills. One exception, on "Quem faz" (2026-12-02, from the maintainer's references): the portrait sits in an arch, the shape of the window tops of Valença's old houses, and the site facts sit on a panel with two larger corners.
- **Home is laid out like a local paper:** opportunities grouped by what the reader can do (Inscrições abertas, Abrem em breve, Em andamento, Encerradas). The first open one is the lead (big image + facts); the rest are compact rows with a thumbnail. Without a photo, the image slot shows the opportunity's real numbers in its theme colors.
- **Next dates** are set like a printed calendar page (big day, short month), the seed of the city calendar.
- **Status** is said by the group heading or as text, never by a colored chip or color alone.
- **Motion:** state changes only (hover underline, focus). No entrance animations.
- **Themes per opportunity** override tokens only (ADR 0009). `gamer` (violet + lime) is used by GameCraft.

## Avoid (from the ui-humanizer audit, 2026-12-02)
Identical card grids with badge chips (replaced by lead + rows on 2026-12-02), display serif on cream (the previous "Vale do Café" identity was dropped for this reason), label above every heading, last words of a title in another color, number rows without source, glass cards, pill buttons, decorative gradients. The only gradient allowed is the dark scrim over photos (stronger at the bottom), for text legibility.

## Photos wanted
At least 1600px wide, horizontal, daylight, no identifiable faces without consent: a wide view of the city (home), Praça XV and the Cathedral, the GameCraft building (Rua Benjamin Guimarães, 104), a municipal school.
