# 0008. Chat for "Pergunte às leis"

- Status: decided in ADR 0021 (search first, chat later)

## Context
A chat answers questions at request time, so it needs a language model call with a secret key. A static site cannot hold that key safely.

## Options to evaluate (Phase 4)
1. Semantic search only, in the browser, with embeddings computed in CI. No AI at request time, always cites the article.
2. A free serverless function (for example Cloudflare Workers) that holds the key and calls the model, with rate limits.
3. Both: search first, optional generated answer.

Decision postponed until the laws corpus exists. Phase 3 (Boletim) only needs AI inside GitHub Actions, which keeps the key in Actions secrets.
