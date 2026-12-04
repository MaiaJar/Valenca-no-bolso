# 0027. Sharing on WhatsApp: ready messages and link previews

- Status: accepted (2026-12-04)

## Context
In Valença most information travels by WhatsApp. A link pasted there should look like something worth opening, and the most useful facts (today's pharmacy, the collection day of one street) should be one tap away from a message.

## Decision
- `WhatsAppLink` builds a plain `wa.me/?text=` link with a ready message: today's pharmacy (rebuilt in the browser if the page is opened on a later day), each place of the waste collection, the phone and bus pages. No third-party script and no tracking; the person chooses who gets it.
- Every page now has a link preview image (1200x630, built at build time with satori and resvg like the opportunity previews): the church-and-coffee illustration, the page title and one line, centred so WhatsApp's square crop keeps it. Main pages have their own (`site/src/lib/og-pages.ts`); other pages use the one of the site. Opportunities keep their own previews.

## Consequences
- WhatsApp caches previews for a while; a changed preview may take time to show for links already shared.
