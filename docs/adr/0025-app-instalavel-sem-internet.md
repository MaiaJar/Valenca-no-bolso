# 0025. Installable app that works without internet (PWA)

- Status: accepted (2026-12-04)

## Context
People on the street need a phone number, the pharmacy on duty or the bus times, often with weak or no signal. Gabriela asked for the site to be installable on the phone and to open without internet, accepting that it shows the last version saved.

## Decision
- Web app manifest (`site/public/manifest.webmanifest`) with paths relative to the site, so it works on the GitHub Pages base path and on a future domain; icons from the favicon (normal and maskable); shortcuts to Farmácia, Telefones, Coleta and Ônibus.
- A service worker written after each build by `scripts/build-sw.ts` from `scripts/sw-template.js`:
  - keeps the essential pages (home, Telefones, Farmácias, Coleta, Ônibus, Oportunidades, Agenda, Dinheiro, Pergunte às leis, Leis novas, Instalar, Sobre, Privacidade, and an offline page) plus the styles, scripts and woff2 fonts, about 670 KB;
  - pages: newest from the network when online, saved copy when not, and the offline page for a page never opened; every visited page is saved too (at most 150);
  - files with a hash in the name: saved copy first; other files: saved copy at once, refreshed in the background;
  - the search (Pagefind) is not saved and needs internet;
  - the version is a hash of the saved files, so each deploy that changes them replaces the old copy.
- Each page carries its build time; without internet a bar at the top says it is the saved version and when it was built. Pages that depend on the date (Farmácias, Coleta) already compute "hoje" in the browser, so they stay right while the saved table covers the date.
- `/instalar/` explains how to install on Android and iPhone, with an install button when the browser offers one, and what works without internet. Linked from the footer and the menu. The privacy page says what is stored on the phone.

## Consequences
- No data leaves the phone; there is no account or push notification.
- If the person stays offline for days, the bar shows how old the copy is. The watcher and daily build keep the online version current.

## Update (2026-12-04): "Usar sem internet"
- `/instalar/` became "Usar sem internet", written for people who rarely install apps: it shows only the steps for the phone in use (Android, iPhone or computer), a one-tap "Instalar no celular" button when Chrome offers it, plain lists of what opens and what needs internet, and short answers (no store, no data, under 1 MB, how to uninstall).
- A Chrome badge on the icon means it was added as a shortcut (for example before the manifest was live, or through a browser that cannot install); the page says to remove it and install again.
- The home page links to it right after the theme tiles; the link hides when the site is already open as the app. The manifest has an `id` so the app keeps its identity if the start page changes.
