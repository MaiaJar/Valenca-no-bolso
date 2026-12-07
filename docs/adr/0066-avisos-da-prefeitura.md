# 0066. Avisos da Prefeitura: SINE e ônibus

- Status: accepted (2026-12-07)

## Context
"Emprego" and "vaga" are frequent searches, and the site only had concursos and cursos. The SINE Valença publishes its list of vacancies as news on valenca.rj.gov.br, every week or two, without a fixed day. The same news site announces changes in bus timetables, like the temporary change of the Valença x Conservatória/Santa Isabel line on 07/12/2026 after the road was closed by the rain. Neither had a place on the site.

valenca.rj.gov.br is a Next.js site. The page carries its data in the React Server Components payload (`self.__next_f.push`), including the result of the news search (`/todas-as-noticias?search=...`), with long texts written apart as `ID:T<hex length>,<text>`.

## Decision
- `pipelines/boletim` command `city-news` reads the news search for "sine", "ônibus" and "transporte coletivo" and writes `data/city-news.json`: the latest SINE post with its text (vacancies, documents, address and hours, as published), and the bus posts of the last 30 days.
- `.github/workflows/city-news.yml` runs twice a day and commits to `avisos/atualizacao` only when something changed (ADR 0004).
- New page `/emprego/`, under "Trabalho e estudo": the latest SINE list with its date (after 14 days it warns that the vacancies may be filled), and the official ways (Emprega Brasil, carteira digital, seguro-desemprego, Oportunidades). "emprego", "vaga", "sine", "currículo" lead there in the search.
- `/onibus/` shows an "Aviso da Prefeitura" box for notices of the last 21 days, with the link to the post (or to its video, when the times are only in a video).

## Consequences
- The text is copied as the Prefeitura wrote it, with the date and the link; if the post changes, the next run picks it up.
- If the Prefeitura changes the site, the run finds nothing and the file stays as it is; the step summary shows it.
