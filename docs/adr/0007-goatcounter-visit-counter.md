# 0007. GoatCounter to count visits

- Status: accepted (2026-12-02)

## Decision
Use GoatCounter (no cookies, no personal data) to count page views, enabled only when the `GOATCOUNTER_CODE` repository variable is set.

## Consequences
Visit numbers can support the project's visibility (for example, when presenting it to the Câmara Municipal) without breaking ADR 0005.
