# 0058. Escolas em Valença, from the Censo Escolar

- Status: accepted (2026-12-07)

## Context
A visitor searched "escolas" and got a hospital and a law article. People want the schools of the city: municipal first, also state and private ones. Private schools seemed to need their permission, but the INEP publishes every school of basic education, public and private, as open data in the Censo Escolar, so listing them needs no one's authorisation. Language schools, cursinhos and free courses are not part of the Censo.

## Decision
- `boletim.cli schools` reads the school table of the Censo Escolar microdata (`download.inep.gov.br`) and keeps the schools of Valença (IBGE 3306107) that are open: name, network (municipal, estadual, federal, privada), district, urban or rural, and stages (creche, pré-escola, fundamental 1 and 2, médio, técnico, EJA, especial). Names come in capitals without accents; they are converted to normal case and common words get their accents back.
- The 2025 microdata no longer carry address and phone. Those come from the most recent Censo that still has them (`--contacts-zip`, `contactsYear` in the file), matched by INEP code, and the page says which year they are from.
- The INEP server does not send its intermediate certificate. The workflow fetches it from the address named in the server's own certificate and verifies against the system roots plus that one; verification is never turned off.
- The workflow "Escolas (Censo Escolar)" runs on demand once a year and opens a branch for review (ADR 0004).
- `/escolas/` lists the schools by network, with filters by network, stage and district, a phone link, a Google Maps link (a plain link, ADR 0005) and the INEP code. A box points language schools and courses to Google Maps. The page is in the menu, weighted for "escola" in the search, and "escola" is one of the ready-made searches.

## Consequences
- The list is as current as the last Censo (published the following year); addresses can be a year older. The page says "ligue antes de ir".
- A school that closed after the Censo still shows until the next one.
