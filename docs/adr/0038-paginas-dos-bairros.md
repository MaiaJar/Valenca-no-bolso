# 0038. A page for each place

- Status: accepted (2026-12-05)

## Context
What matters to a resident depends on where they live, and it was spread over several pages: the waste collection table, the list of health units, the emergency numbers. A person searching "coleta Cambota" landed on a long table.

## Decision
- `/bairros/<place>/` for each of the 111 places of the waste collection table (names as the Prefeitura writes them), and `/bairros/` listing them A to Z, under "Dia a dia na cidade" as "Seu bairro".
- Each page has: the collection days and shifts (today highlighted in the visitor's date), the health unit named after the place when there is one (ESF/EAP/Subunidade with exactly the same name, accents and case ignored; 23 places match), the emergency numbers and links to the daily pages. Sources and dates as on the original pages.
- A unit named after the place is not claimed to be the one that serves it; the page shows the 2024 list's own warning to call before going.
- "Guardar como meu bairro" uses the same `vnb:bairro` key as the home page and the coleta page (ADR 0031); the home card links to the saved place's page, and each place on the coleta page links to its page.
- Like law articles (ADR 0030), place pages are not kept on the phone at install; they are saved when visited.
