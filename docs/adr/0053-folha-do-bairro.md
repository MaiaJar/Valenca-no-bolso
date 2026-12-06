# 0053. A printed sheet per neighbourhood

- Status: accepted (2026-12-06)

## Context
The phone sheet (ADR 0043) has the city-wide numbers. What changes from house to house, the collection days and the health unit, is on each place page (ADR 0038), which people with little use of phones will not open often.

## Decision
- Each place page prints as one A4 sheet: the place name, the collection days, the health unit with address and phone, and the emergency numbers in large boxes. An "Imprimir folha do bairro" button (shown only with JavaScript) opens the print dialog; the browser menu works too.
- Print styles hide what changes during the day or only works on screen: header, footer, buttons, "today" line, next buses, links and source lines.
- At the bottom, a QR code to the page itself (drawn at build time with `qrcode`, as in ADR 0043) for the pharmacy on duty, buses and updates, with the date the collection table was checked.
- No new pages: the 111 place pages print themselves. "Chegou em Valença?" mentions it.

## Consequences
- Each place page carries a small inline SVG (the QR code), hidden on screen.
