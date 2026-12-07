# 0054. Search says what the site covers

- Status: accepted (2026-12-07)

## Context
A first visitor typed "sushi" in the search, expecting shops and restaurants as on Google. Nothing came back and the site looked broken. The box said nothing about what kind of thing it finds, and an empty result gave no way forward.

## Decision
- Under the label, one line says what the site covers (public information of the city) and that shops and restaurants are not in it yet. The placeholder uses words that always find something.
- Ready-made searches ("Experimente: farmácia, Conservatória, concurso, coleta, feriado") sit under the box. They are links to `?q=`; with JavaScript they fill the box and search without reloading.
- When nothing is found, a box says the term is not on the site yet and offers a link to the same words on Google Maps, limited to "em Valença - RJ", followed by the site's themes from `lib/nav.ts`.
- The Maps link is a plain link (ADR 0005): nothing is sent to Google unless the visitor taps it, and the page says so.
- Searched words are not counted or logged anywhere. The page promises that what is typed stays in the browser, and that promise stays.

## Consequences
- No data to keep: Google Maps keeps the shops' hours and phones.
- We do not learn which searches fail. If a business guide is considered later, demand has to be measured another way (for example, asking people directly), not by logging searches.

## Addendum: near misses
Pagefind forgives typos, so "sushi" found five pages about the SUS and the box above never showed. A result now counts as a real match only when its text has a word that starts like each typed word, minus the last two letters (at least four), so "farmacias" still finds "farmácia". When no loaded result matches that way, the status says nothing was found with that word, the Maps box shows, and the similar pages stay listed below it.
