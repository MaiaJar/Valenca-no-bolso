# 0036. "Chuva forte: o que fazer"

- Status: accepted (2026-12-05)

## Context
With the INMET alerts on the home page (ADR 0034), people also need to know what to do and how to be warned. Summer storms are the most common emergency in Valença.

## Decision
- A page `/chuva/`, in the "Saúde e emergência" theme: the INMET alert in force (the same component as the home page), large buttons for 199, 193 and 192, how to get the Defesa Civil's alerts by SMS (send the CEP to 40199), and what to do before, during and after a storm.
- The guidance is a plain rewording of the national Defesa Civil's leaflet "Chuvas Intensas"; the SMS steps follow the federal service page on gov.br. Both are linked with the date they were checked. Nothing is added from unofficial sources.
- The page is kept on the phone at install (ESSENTIAL_PAGES): it is most needed when the network fails.

## Consequences
- The page has no local information about risk areas or shelters in Valença, because no official list was found. If the Prefeitura or the Defesa Civil publishes one, it belongs here.
