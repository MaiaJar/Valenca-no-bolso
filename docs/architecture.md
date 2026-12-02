# Architecture

```mermaid
flowchart LR
  subgraph Public sources
    F1[Boletim Oficial PDFs]
    F2[Calls and official posts]
    F3[Municipal laws]
    F4[PNCP / transparency portal]
  end
  subgraph GitHub Actions
    P1[boletim pipeline]
    P2[laws pipeline]
    P3[spending pipeline]
    PR[Pull request for review]
  end
  subgraph Repository
    D[(data/*.json)]
  end
  subgraph Build
    V[validate]
    A[Astro build]
    GP[GitHub Pages]
  end
  F2 -->|manual curation| D
  F1 --> P1 --> PR --> D
  F3 --> P2 --> PR
  F4 --> P3 --> D
  D --> V --> A --> GP
```

- **Static:** every page, the search and the eligibility checker.
- **Automation:** CI on pull requests, deploy on `main`, weekly link check, scheduled pipelines (from Phase 3).
- **Data:** JSON in `data/`, validated by the contract in `site/src/schemas/`.

How features connect: the Boletim pipeline turns acts classified as course, exam, call or program into draft opportunities (pull requests), events into Agenda drafts, and contract extracts into links to PNCP records. Any page can reference law articles through `lawRefs`.

Decisions are recorded in [`adr/`](adr/).

## Known risks
- **Scheduled workflows stop after 60 days without repository activity** (GitHub rule; scheduled runs do not count). Effect: the daily rebuild stops and date-based statuses freeze. Mitigations: GitHub e-mails a warning; re-enable in the Actions tab; every page shows a "may be outdated" notice 30 days after `verifiedAt`, computed in the browser. From Phase 3 the Boletim pipeline produces regular commits.
- **"Closed because places ran out"** cannot be detected from dates. It needs a manual `"status": "closed"` (reported by visitors through the correction form or noticed by the maintainer).

## Status
The page shows an *effective* status computed at build time from the dates in Valença's timezone (`site/src/lib/status.ts`): a manual `closed` always wins, a past `closesAt` closes, a future `opensAt` means upcoming. The site is rebuilt daily.
