# 0061. Faculdades em Valença, from the Censo da Educação Superior

- Status: accepted (2026-12-07)

## Context
"faculdade", "universidade" and "Enem" found nothing in the search test (ADR 0059). The INEP publishes every year the Censo da Educação Superior with every institution and every course of the country, including distance courses by the municipality of their polo.

## Decision
- `boletim.cli colleges` reads `MICRODADOS_CADASTRO_CURSOS_<ano>.CSV` and `MICRODADOS_ED_SUP_IES_<ano>.CSV` from the microdata zip and keeps the undergraduate courses whose municipality is Valença (IBGE 3306107), grouped by institution; a course with several records (shifts, curricula) becomes one line with the seats added up. The address comes from the institution table only when the institution is based in Valença.
- The download uses `.github/scripts/inep-get.sh`, shared with the schools workflow, which completes the INEP certificate chain (ADR 0058).
- The workflow "Faculdades (Censo da Educação Superior)" runs on demand once a year and opens a branch for review (ADR 0004).
- `/faculdades/` shows the in-person courses with degree and yearly seats, the distance courses by institution in closed blocks, and the official ways in: Enem (Página do Participante) and Sisu, Prouni and Fies (Acesso Único do MEC). Search shortcuts send "faculdade", "Enem", "Sisu", "Prouni", "EAD" and similar words there.

## Consequences
- The Censo comes out a year later (the 2024 edition in 2025); the page says to confirm seats and shifts with the institution.
- Polo addresses are not in the microdata; the page asks people to confirm them with the institution.
