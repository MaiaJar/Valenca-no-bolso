# 0005. Privacy by default

- Status: accepted (2026-12-02)

## Decision
- No cookies, no forms, no personal data collected. The eligibility checker runs only in the browser.
- Fonts are self-hosted (Fontsource), not loaded from Google Fonts, so visitors' IPs are not sent to a third party.
- Maps are links that open Google Maps, never embedded iframes.

## Consequences
Slightly larger repo (font files) in exchange for no third-party requests on page load.
