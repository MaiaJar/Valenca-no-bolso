# 0015. Municipal bus lines: the timetable posted at the Rodoviária counts as a source

- Status: accepted (2026-12-03)

## Context
Lines between the districts and Valença's centre are municipal. The Prefeitura publishes no timetable online, and an access-to-information request (LAI) was sent on 2026-12-02. Meanwhile the timetable for Parapeúna x Valença is posted at the Rodoviária de Valença, and people who ride the line confirm it is the one in use.

## Decision
- A timetable posted at a public place of the service (the Rodoviária) is accepted as a source for municipal lines, in its own contract (`site/src/schemas/bus-municipal.ts`, `data/bus-municipal/<slug>.json`), separate from the DETRO-RJ lines.
- Every such line keeps the photo of the timetable (`site/src/assets/bus/`), where it is posted, the start date printed on it and the day it was transcribed. The page shows the photo so anyone can check the transcription, and says the Prefeitura has not confirmed it yet.
- When the LAI answer arrives, `officialCheck.status` becomes `confirmed` or `different`; if different, the official table replaces the posted one.

## Consequences
- The page now covers a district line that was missing, without presenting it as official data.
- Photos of timetables only, never of people.
