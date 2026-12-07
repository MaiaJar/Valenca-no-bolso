# 0059. Search: shortcuts first, law articles apart

- Status: accepted (2026-12-07)

## Context
140 searches an ordinary visitor would make were run against the site. The site had the answer for many of them, but a law article came first: "polícia", "bombeiros", "vacina" and "buraco na rua" opened articles of the Código de Posturas while the phone numbers sat on the Telefones page further down. Law articles are thousands of short pages, so Pagefind ranks them high for any word they use. The same thing hid the Google Maps box of ADR 0054: "restaurante" or "academia" appear in some article, so the search believed it had found something.

## Decision
- A fixed list of shortcuts (`site/src/lib/search-shortcuts.ts`) takes everyday words to the page or section that answers them: emergency words to the emergency phones, "posto de saúde" to the posts, "vacina" and "exame" to the health services, "buraco" and "poste" to Serviços Públicos, "emprego" to Oportunidades, "IPTU" to Pergunte às leis, and so on. A keyword matches the start of a typed word with at most two extra letters, without accents; the longest keyword wins. At most two shortcuts show, above the results, and they work offline because they need no index.
- Law articles are searched apart (Pagefind filter `secao`) and shown in a closed block "Nas leis da cidade: N artigos". It opens by itself only when there is no practical page and no shortcut.
- When the words only appear in laws, the search says so and shows the Google Maps box and "Quero isso no site".
- The search script became a bundled TypeScript module so it uses the same shortcut list the tests check.

## Consequences
- New pages need their words in the list; a test fails if a shortcut points to a page that does not exist.
- Searches that are really about laws still find them one tap away.
