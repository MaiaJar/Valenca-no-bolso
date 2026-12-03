# Data contracts

## Opportunity (`data/opportunities/<slug>.json`)

Source of truth: [`site/src/schemas/opportunity.ts`](../site/src/schemas/opportunity.ts). Generated JSON Schema: [`schemas/opportunity.schema.json`](../schemas/opportunity.schema.json). Example: [`gamecraft-valenca-2026.json`](../data/opportunities/gamecraft-valenca-2026.json).

Rules enforced in CI, beyond types:
- the file name is `<slug>.json`, slug in kebab-case (`name-year`);
- every `sourceId` used in highlights, eligibility, registration, steps, organizers and discrepancies exists in `sources`;
- links are `https`;
- a source without `url` must have a `note`;
- `timeline` is in chronological order, undated steps last, and an undated step needs `dateNote`;
- `verifiedAt` is not in the future; without `closesAt`, `closesNote` is required;
- `shortLinks` (e.g. `["gamecraft"]` -> `/gamecraft/`) are unique across guides and never clash with a page of the site;
- `status: "draft"` is never published. The page shows the effective status computed from the dates (`site/src/lib/status.ts`).

## Adding a new opportunity
1. Copy the GameCraft file, rename it to the new slug and fill it from the official sources.
2. Every fact gets a `sourceId`. Contradictions between sources go to `discrepancies`, missing information to `unknowns`.
3. `npm run validate` locally, then open a pull request. The page is generated automatically.

## Versioning
`schemaVersion` changes only on breaking changes. Record each change here.

| Version | Date | Change |
|---|---|---|
| 1 | 2026-12-02 | First version (pre-release adjustment the same day: `highlights[].sourceId` became `sourceIds[]`) |
| 1 | 2026-12-02 | Additive: `timeline[]` (stages with `start`, optional `end`, `dateNote` when undated, in chronological order), `eligibility` optional, organizer role `exam_board` |
| 1 | 2026-12-02 | Additive: `shortLinks[]` (short addresses that redirect to the guide); `registration.channel: "in_person"` changes the checker's wording |

## Bus lines (`data/bus/<detro id>.json`)
Contract: `site/src/schemas/bus.ts`. Copied from DETRO-RJ; see ADR 0012.

## Cultural agenda (`data/events/`, `data/events-annual/`)
Contract: `site/src/schemas/event.ts`. See ADR 0013.
