# 0067. Busca: palavras pequenas, leis certeiras, multa e protocolo

- Status: accepted (2026-12-10)

## Context
Searching "multa de parar onde não pode" or "multa de estacionamento" brought the Boletim Oficial and law articles that only shared "de", "onde" or "para" with the search; "abrir protocolo" found nothing useful. The person needed to contest a parking fine from the Guarda Municipal and open a protocol at the Prefeitura, and the site had neither.

## Decision
- Only the words that carry meaning go to Pagefind: small words (de, onde, não, pode, quero, meu...) are dropped (`keyWords`). In the text, a small word is never a match: "parar" is not found in "para".
- A law article is shown only when every word of the search is in the same passage. Articles that share one word are no longer listed. Up to 20 articles are checked, 8 shown.
- When the search has a shortcut, near misses and the archive pages (Boletim Oficial, Para onde vai o dinheiro) are not listed: they mention almost every word.
- Onde resolver gets two items: "Multa de trânsito em Valença (como recorrer)" (Departamento de Trânsito, defesa prévia, JARI de Valença, CETRAN-RJ; Detran-RJ list of municipal traffic bodies) and "Abrir protocolo na Prefeitura" (Protocolo Geral at the Centro Administrativo; every request becomes an SEI process since Decreto 134/2025). Words like multa, estacionar, recorrer multa, jari, protocolo, requerimento lead there.

## Consequences
- These two items carry the Centro Administrativo address, an exception to ADR 0063: it is the Prefeitura's seat and has not moved in decades.
- A search made only of small words still goes to Pagefind as typed.
