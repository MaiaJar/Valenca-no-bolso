# 0065. Todas as farmácias

- Status: accepted (2026-12-07)

## Context
"Farmácia" is one of the most common searches, and the site only had the duty roster: fifteen names, most without address or phone. The CNES (ADR 0060) lists only the pharmacies that registered there, about half of them. The register of companies of the Receita Federal (CNPJ) is open data, updated every month, and has the main activity, trade name, address and phone of every establishment.

## Decision
- `pipelines/boletim` command `pharmacies` reads the Estabelecimentos files and keeps the active establishments (situação 02) of Valença (RJ) whose main activity is a pharmacy: CNAE 4771-7/01 (drogaria), /02 (manipulação) and /03 (homeopatia). Output: `data/pharmacies.json` (name, kind, address, neighbourhood, phone).
- Pharmacies cannot be MEI and need a pharmacist in charge, so they are businesses and their address is a shop. E-mails and partners are never read. An establishment without a trade name is left out, since the company name could be a person's.
- Phones go through the same check as the CNES (DDD 24, real shape, no 2222-2222). A phone found in three or more registers is dropped: it is usually the accountant's.
- `.github/workflows/pharmacies.yml` downloads the base once a month from the Receita's public WebDAV share (about 5 GB) and commits to `farmacias/atualizacao` for review (ADR 0004).
- `/farmacias/` gets a section "Todas as farmácias de Valença", grouped by neighbourhood, with phone and a plain Google Maps link. The duty roster stays on top.

## Consequences
- A pharmacy that opened this month shows up next month; one that closed stays until the Receita updates its situation.
- Opening hours are not in the register; the page says to call or check the map.
