# 0016. Boletim and Oportunidades: links and leads, not automatic drafts

- Status: accepted (2026-12-03). Replaces step 4 of ADR 0014 ("acts become draft opportunities").

## Context
ADR 0014 planned that concursos and processos seletivos found in the Boletim would become draft opportunities. An opportunity guide needs verified facts with a source for each one: eligibility questions, registration dates and channel, steps, organizers. The Boletim act gives a title and a page, not those facts. An automatic draft would have to leave most fields empty (failing the contract) or fill them by guessing.

## Decision
1. **Links.** An opportunity can declare `boletim.match`: phrases that identify its acts (for example "PROFESSOR III E PROFESSOR IV"). Its page gets a "No Boletim Oficial" section listing the matching acts, newest first, each with its summary or subject and a link to its page in the PDF. Retificações, convocações and results show up there as soon as their edition is merged.
2. **Leads.** The daily Boletim run lists, in the review issue, the selections and editais of the new editions that no guide covers yet ("Possíveis oportunidades novas"), with links to the PDF page. A guide is then written from the full edital, by hand or in the weekly review, as before.

## Consequences
- No guide is created from a title alone; the contract and the "source in everything" rule stay intact.
- Guides stay current: a new retificação in the Boletim appears on the guide's page without editing the guide.
- Matching is by phrase, so a phrase too broad could attach another selection's acts; phrases are reviewed with the guide.
