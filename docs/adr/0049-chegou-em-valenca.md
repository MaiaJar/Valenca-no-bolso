# 0049. "Chegou em Valença?"

- Status: accepted (2026-12-06)

## Context
The site already answers most first-week questions of someone who just moved to the city (health unit, rubbish collection, buses, rain alerts, where the Prefeitura is), but spread across many pages that a newcomer does not know to look for.

## Decision
- New page `/chegou/`, linked in the menu under "Dia a dia na cidade": eight steps in the order they tend to be needed, each a short text and links to the site's own pages, which carry the official sources.
- A card "Endereços para guardar" with the Centro Administrativo, the Câmara, the Pronto Socorro and the Central de Imunização, read from `data/contacts.json`, so it changes with the phone page.
- No new data and no new claims beyond what those pages already state, apart from general guidance (register at the neighbourhood health unit).
- A `bus` icon was added to the icon set.

## Consequences
- When a page is added that a newcomer needs, this list should be updated with it.
