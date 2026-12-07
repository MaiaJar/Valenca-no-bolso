# 0055. "Quero isso no site"

- Status: accepted (2026-12-07)

## Context
ADR 0054 left the site with no way to learn which searches fail, because the search page promises that what is typed stays in the browser. Most people in Valença have no GitHub account, so the correction form (ADR 0032) does not work for requests.

## Decision
- In the "not on the site yet" box of the search, a "Quero isso no site" button. Only when tapped, the searched word is sent to GoatCounter (ADR 0007) as an event named `quero-no-site/<word>` (lowercase, no accents, up to 60 characters), with the word as typed as its title. Nothing else about the visitor is sent.
- The text next to the button says exactly that before the tap. The privacy page explains it too.
- One request per word per page visit; the button turns into "Pedido anotado".
- Without the counter (no `GOATCOUNTER_CODE`) the button does not exist. If the counter did not load (no internet, a blocker), the page says so and points to Instagram.

## Consequences
- Requests show up in the GoatCounter dashboard as pages starting with `quero-no-site/`, with how many people asked for each word.
- Words are typed freely, so a request can contain anything. GoatCounter keeps only the word and the count; nothing links it to a person.
