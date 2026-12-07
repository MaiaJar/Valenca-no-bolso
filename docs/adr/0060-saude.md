# 0060. Saúde em Valença, from the CNES

- Status: accepted (2026-12-07)

## Context
In the test of everyday searches (ADR 0059), "UPA", "dentista", "exame de sangue", "clínica" and "laboratório" found nothing useful. The phone list has the postos and the Prefeitura's health services, but not the UPA, the hospitals, the clinics or the laboratories. The Ministério da Saúde keeps all of them, public and private, in the Cadastro Nacional de Estabelecimentos de Saúde (CNES), published every month as open data.

## Decision
- `boletim.cli health` reads `tbEstabelecimento` from the monthly CNES base on the DATASUS FTP (`BASE_DE_DADOS_CNES_AAAAMM.ZIP`, about 750 MB) and keeps the services located in Valença (code of the unit starting with 330610) that are not deactivated.
- Listed: UPA and pronto-socorro, hospitals, postos (ESF/UBS), public specialised services (CAPS, dental specialities, physiotherapy, municipal laboratory and pharmacy, home care, regulation), clinics and laboratories or imaging, public, philanthropic or private.
- Left out on purpose: individual offices (consultório isolado), which often carry the professional's name and home address; private pharmacies (the duty roster has them); ambulances, administrative units, therapeutic homes (people live there). The CPF columns of the table are never read into the output.
- Phones are kept only when they are numbers of the region (DDD 24) with a valid shape; placeholders such as 2222-2222 are dropped.
- The DATASUS API (apidadosabertos.saude.gov.br) refuses connections from outside Brazil, so the GitHub runner uses the FTP, which answers.
- The workflow "Saúde (CNES)" runs on the 20th of each month and on demand, and opens a branch for review only when the list changed (ADR 0004).
- `/saude/` groups the services, says who runs each one (público, filantrópico, particular) and when it is open 24 hours, with phone, map link and CNES code; it starts with SAMU 192 and the duty pharmacy, and ends with Google Maps searches for individual professionals. Search shortcuts send "UPA", "hospital", "dentista", "laboratório" and similar words there.

- A "Pelo SUS" box (`SUS_PATHS` in `site/src/lib/health.ts`) tells, for dentista, saúde mental, fisioterapia, exames, remédio, idoso and consulta de criança, the public way in and which services do it, by CNES code; a test fails if a code is missing from the data. Search shortcuts for "dentista", "psicólogo" and "fisioterapia" open that box. A form for professionals to ask to appear is saved in `docs/ideas/cadastre-seu-consultorio.md`.
- The postos group of the phone list (`data/contacts.json`, used by Telefones, the printable sheet and the bairro pages) now comes from the same CNES base: the Prefeitura's 2024 PDF it used was taken down. Casa de Saúde da Mulher, Subunidade Carambita and ESF Juparanã CAIC are not active postos in the CNES and left that list.

## Consequences
- Data is as good as each service keeps its CNES record; the page says "ligue antes de ir".
- One monthly download of about 750 MB on the runner.
