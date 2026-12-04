# 0023. Perguntas comuns do Pergunte às leis: answers written in CI, reviewed in a PR

- Status: accepted (2026-12-04)

## Context
The article search (ADR 0021) matches words, not meaning. People ask "quem conserta a calçada?" or "posso cortar uma árvore?", and the answer is spread over a few articles written in legal language.

## Decision
- A fixed list of about 27 common questions lives in `pipelines/boletim/boletim/questions.py`, each with keywords and the laws it may touch. New questions are added there.
- For each question, a small BM25 ranking over `data/laws` picks 10 candidate articles; the Gemini model (same key and free tier as the Boletim, ADR 0014) answers in 2 to 4 plain sentences using only those articles and citing their ids. An answer is dropped if it cites anything outside the candidates, cites nothing, is too long, or the model says the laws do not cover the question.
- The `questions` mode of the Boletim workflow writes `data/law-questions.json` to the branch `leis/perguntas`; it keeps answers already reviewed and only writes the missing ones (`--redo ID` rewrites one). Nothing is published until Gabriela reviews and merges the pull request (ADR 0004).
- The contract checks the shape, no em dash, and that every cited article exists. The page says the answers were written with AI help from the cited articles and reviewed, and that the text of the law is what counts. Each article page links back to the questions that cite it.

## Consequences
- No AI runs when someone visits the site; Phase 2 (live chat) stays as in ADR 0021.
- When a law changes (new PDF), the questions citing it should be redone and reviewed again.
