# 0068. Respostas das leis na busca

- Status: accepted (2026-12-10)

## Context
Pergunte às leis has short answers, written from the articles and reviewed, to the questions people ask the most (ADR 0023). The site search did not use them: "som alto" found the Pergunte page as a shortcut, and the person had to open it, find the question and expand it. The search box inside Pergunte às leis had the same problem fixed in the site search by ADR 0067: small words like "de" brought articles that had nothing to do with the question.

## Decision
- The site search shows, at the top, up to two answers from Pergunte às leis ("O que dizem as leis da cidade") when every meaningful word of the search is in the question, or in the question and its answer. Questions that match by their own words come first. Each one links to the cited articles. The answers ship with the page, so they show at once, even offline.
- The search inside Pergunte às leis uses the rule of ADR 0067: only meaningful words go to Pagefind, and an article shows only with every word in it.
- Three new common questions, to be answered by the "questions" mode of the Boletim workflow and reviewed: where it is forbidden to park (Código de Posturas, art. 123), how to defend against a fine from the Prefeitura (art. 232: 20 days, at the Protocolo Geral) and what to do with construction debris.

## Consequences
- More common questions make the search better; the list lives in `pipelines/boletim/boletim/questions.py`.
