# 0003. One data contract (Zod), exported as JSON Schema

- Status: accepted (2026-12-02)

## Decision
`site/src/schemas/opportunity.ts` (Zod) is the single source of truth. It is used by Astro at build time and by `scripts/validate-data.ts` in CI. `schemas/opportunity.schema.json` is generated from it for the Python pipelines, and CI fails if the export is outdated.

## Consequences
- One definition, no drift between site, CI and pipelines.
- Cross-field rules (every `sourceId` exists, dates are coherent) live in `superRefine` and cannot be expressed in JSON Schema. Pipelines must still go through the CI validator, which they do because they open pull requests (ADR 0004).
