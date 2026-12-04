# Valença no Bolso

Independent civic tech project that explains public information from Valença (RJ, Brazil) in plain Portuguese: free courses, public exams and calls, the municipal official gazette, local laws and public spending. Every page links to the official source.

> Projeto independente e não oficial. O site não usa cookies e não coleta dados pessoais.

## Status
- [x] Phase 0: foundation (Astro, data contract, CI, deploy, ADRs)
- [ ] Phase 1: Oportunidades v1. Done: [GameCraft Valença](data/opportunities/gamecraft-valenca-2026.json) guide and [teachers' public exam](data/opportunities/concurso-professores-valenca-2026.json) timeline
- [ ] Phase 2: more opportunities, search
- [ ] Later: city calendar with colored period bars ([idea](docs/ideas/agenda-calendar.md))
- [ ] Phase 3: Boletim Oficial explained (collection, extraction, AI summaries reviewed by a human)
- [x] Phase 4: Pergunte às leis (busca; chat depois)
- [ ] Phase 5: Para onde vai o dinheiro

## How it works
A static site (Astro) generated from versioned JSON files and published on GitHub Pages. Data is validated against a contract before every build; automation proposes changes through pull requests and never publishes by itself. See [docs/architecture.md](docs/architecture.md) and the [ADRs](docs/adr/).

```
site/        Astro site (pages, components, design tokens, data contract)
data/        Published data, one JSON per record
schemas/     JSON Schema generated from the contract (for Python pipelines)
scripts/     Data validation, schema export, accessibility check
tests/       Contract tests
docs/        Architecture, data contracts, ADRs
```

## Running locally
Requires Node 22.23+.

```bash
npm install
npm run dev          # http://localhost:4321/valenca-no-bolso/
npm run validate     # check data/ against the contract
npm test             # contract tests
npm run build        # validate + build to site/dist
npm run a11y         # axe accessibility check on the build (needs Chrome; CHROME_PATH to override)
```

## Publishing
1. Create the repository `valenca-no-bolso` on GitHub and push.
2. Settings > Pages > Source: **GitHub Actions**.
3. Recommended: Settings > Branches > add a rule for `main` requiring a pull request and the **CI** check. Deploy already reruns the full CI, but this keeps every change reviewable.
4. Optional: create a free GoatCounter site and set the repository variable `GOATCOUNTER_CODE`.
5. Issues must stay enabled: the "Encontrou um erro?" link on each page opens the correction form (`.github/ISSUE_TEMPLATE/correcao.yml`).

## License
Code: MIT. Content summarizes public documents; always check the official source.
