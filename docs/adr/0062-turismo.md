# 0062. Turismo e passeios

- Status: accepted (2026-12-07)

## Context
"cachoeira", "museu", "serenata", "pousada" and "hotel" found nothing useful in the search test (ADR 0059). Two official sources cover them: the Prefeitura's page "Atrações Turísticas de Valença", which lists attractions by district with price, address, contact and booking notes, and the Cadastur, the Ministério do Turismo's register of lodging, published as open data every quarter on dados.turismo.gov.br.

## Decision
- `boletim.cli tourism` reads the Prefeitura's page (text blocks after "Organizadas por Distrito": district headings, a name usually ending in a dash with the price in the next block, then "Endereço:", "Contato:" and other labelled fields) and the newest quarter of "Meios de Hospedagem" from the Cadastur API, keeping lodging in Valença that is regular and in operation. E-mails are not kept from either source. Lodging registered under a person's own name, without a word such as pousada or hotel, is left out.
- If the page changes and nothing is recognised, the command prints the text it saw and keeps the old file.
- The workflow "Turismo" runs on the 5th of each month and on demand, and opens a branch for review only when the content changed (ADR 0004).
- `/turismo/` lists the attractions by district (free ones marked, booking notes shown), with phone, WhatsApp mark, Instagram, site and map links, then the lodging with type, number of rooms, phone and site. It points to the Agenda for serestas and shows and to the bus timetables. Search shortcuts send "pousada", "hotel", "cachoeira", "museu", "serenata" and similar words there.

## Consequences
- The Prefeitura's page has no date; each run records when it was checked.
- Lodging without Cadastur registration does not appear; the page says so.
