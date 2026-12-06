# 0041. Speed on a basic phone

- Status: accepted (2026-12-05)

## Context
Many people in Valença use cheap Android phones on prepaid mobile data. We measured 15 pages with Chrome emulating such a phone: a 360 px screen, the processor slowed six times, and a weak 4G connection (150 ms latency, 1.6 Mbit/s), first visit, files served compressed as GitHub Pages does.

Every page already showed its main content in under 1.2 s. Two things were wasteful:
- The landscape drawn in the header was 54 KB of SVG inside every page, more than half of most pages. Its coordinates had two or three times more points and digits than can be seen at the size the header is drawn.
- On the first visit the service worker (ADR 0025, 0030) downloads about 1.6 MB to make the site work offline, including font files for alphabets the site never uses (Thai, Vietnamese, extended Latin) and about 1 MB of search index.

## Decision
- The header landscape keeps its shapes with fewer points (36 per ridge, 40 per stripe edge), whole numbers across and one decimal down, and implicit line-tos. 54 KB became 14 KB per page (about 4.5 KB compressed). Screenshots at 360, 1440 and 2560 px wide, before and after, differ by at most 23 of 255 in any pixel, invisible to the eye.
- Font files for other alphabets are no longer saved at install. The browser only asks for them if a page has one of those letters, and then they are saved like any other file.
- When the phone has data saving on, or is on 2G, the search files are not downloaded at install. They are saved as searches are made online. Everyone else still gets search that works offline from the first visit.

## Consequences
- Every page is about 11 KB lighter when compressed, around a third of a page once the styles and fonts are already on the phone.
- The first visit fetches about 50 KB less in the background, or about 1 MB less with data saving on.
- With data saving on, searching without internet only finds what was already searched online.
- The Boletim page is the heaviest (about 86 KB compressed, 5,900 elements, all editions in one page), still showing in under 1 s in the test. If it grows much more, splitting older editions by year is the next step.
