# 0009. Visual themes per opportunity

- Status: accepted (2026-12-02)

## Decision
The site has one base identity, "Valença em foto" (see docs/DESIGN.md; it replaced the first "Vale do Café" identity on 2026-12-02 after a design audit). An opportunity can choose a predefined theme in its JSON (`"theme": "gamer"`). Themes only override design tokens (CSS variables) and never contain free CSS. Header and footer always keep the base identity.

## Consequences
- Pages can match their audience (the GameCraft page uses a violet and lime "player pass") while still looking like one site.
- Each theme defines every text color for light and dark mode; the CI accessibility check catches low contrast.
