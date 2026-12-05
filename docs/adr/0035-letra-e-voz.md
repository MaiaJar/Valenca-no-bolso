# 0035. "Letra e voz": bigger text and reading aloud

- Status: accepted (2026-12-05)

## Context
Many people in Valença who need the site most (older people, people who read with difficulty) struggle with small text and long pages. Browser zoom and the phone's own accessibility settings exist, but few people know them.

## Decision
- A button "Aa" in the header ("Letra e voz" on wider screens) opens a small panel, like the Menu, with:
  - **Tamanho da letra:** Normal, Grande (118.75%) and Maior (137.5%). Every size on the site is in rem, so the root font size scales the whole page. The choice is kept in `localStorage` (`vnb:letra`) and applied by an inline script in `<head>` before the page paints, so it does not flicker.
  - **Ouvir esta página:** the browser's own speech synthesis (`speechSynthesis`), in Brazilian Portuguese when the device has that voice, reads the page's main content in short pieces; "Parar" stops it. Hidden when the browser has no speech synthesis. Nothing is sent anywhere by the site.
- The button appears only with JavaScript; without it nothing changes.

## Consequences
- How the voice sounds depends on the device (most phones have a good pt-BR voice; some desktop browsers need it installed).
- Reading aloud takes the visible text of the page in document order; tables and long lists read as plain sentences.
