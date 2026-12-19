# Contributing

Thanks for helping improve OpenLeague. This guide covers contributing to the
**engine** — the site, stats, admin, theming, and infra that everyone forks.
It's not about editing your own league's data (that's the [README](README.md));
it's about improving the code itself.

For a system-level map (data flow, plugins, privacy stripping, theming, deploy),
read [`ARCHITECTURE.md`](ARCHITECTURE.md) first — it's short.

## The one rule: never commit real data

OpenLeague is **public code, private data**. Only `data/sample/` (fake
placeholder data) is tracked. Everything else under `data/` is gitignored, and so
are real logo files (`public/assets/logo*.svg`) and `.env`.

Before every commit:

- Develop and test against **sample data** (`npm run dev`) unless you're
  specifically debugging real-data behavior.
- Never add real names, finances, logos, or team names to a commit. `legal_name`
  and (when hidden) `team_name` are stripped from the build by design — don't
  work around that.
- Sanity-check with `git status` / `git diff --staged`. If you see anything
  under `data/` other than `data/sample/` or `data/.gitkeep`, stop.

See [Sample vs. real data](README.md#sample-vs-real-data-the-privacy-model) in
the README for the full model.

## Dev setup

Requires **Node 20+** and npm.

```bash
npm install
npm run dev        # http://localhost:5173 — sample data + admin UI at /admin
```

Common scripts:

```bash
npm run typecheck  # tsc -b --noEmit — must be clean before you push
npm run build      # production static build (sample data) → dist/
npm run preview    # serve the built dist/ locally
npm run screenshots  # capture every page into test-results/pages/
```

There is no linter or test runner wired up yet (see the README
[roadmap](README.md#roadmap)) — `npm run typecheck` is the gate.

## Project layout

```
data/sample/        Committed placeholder data (the five JSON files)
src/
  lib/              types.ts (data model), data.ts (loader), stats.ts
                    (derived stats), theme.ts (brand → CSS vars)
  components/       shared UI (Badge, Card, DataTable, Trophy, StatTile, …)
    charts/         hand-rolled SVG charts (LineChart, AreaChart)
  pages/            Landing, Roster, History, Finances (+ per-page CSS)
  admin/            dev-only CRUD UI + validation (excluded from prod)
  styles/           global.css — design tokens
vite-plugins/       admin-api (dev writes), public-data (privacy stripping)
infra/              Terraform for S3 + CloudFront
scripts/deploy.sh   build:real → s3 sync → CloudFront invalidation
```

## How the data layer works (for contributors)

Understanding this keeps changes safe:

- **The data model is `src/lib/types.ts`.** If you change a field, update the
  interface there, the admin validation (`src/admin/validation.ts`), the
  `data/sample/` files, and the data-model tables in the README — keep them in
  sync.
- **`data.ts` exposes one `data: LeagueData` object.** Pages and stats import
  from it, never from raw JSON. It's built to never throw on empty arrays.
- **Derive, don't store.** New stats belong in `src/lib/stats.ts` as pure
  functions of `data`, not as new stored fields. Guard every division.
- **Privacy fields are stripped at build time.** `legal_name` (always) and
  `team_name` (when `show_team_names` is false) are blanked by
  `vite-plugins/public-data.ts` before they reach the bundle. The admin edits the
  real values via the dev-only API instead. Don't route private fields around
  this.
- **The admin is dev-only.** It and its write API are tree-shaken / dev-gated out
  of production. Keep new admin code inside `src/admin/` and its API inside the
  `configureServer` middleware so that stays true.

## Coding conventions

Observed throughout the repo — please match them:

- **TypeScript strict.** `strict`, `noUnusedLocals`, `noUnusedParameters`,
  `noFallthroughCasesInSwitch` are all on. Type things properly; avoid `any`.
- **Imports use the aliases:** `@/` → `src/`, `@data/` → the active data dir.
- **Logic in `src/lib`, presentation in `src/components` / `src/pages`.** Don't
  put stat calculations in components.
- **No new runtime dependencies** without a strong reason. The project
  deliberately ships only React + React Router — no CSS framework, no chart
  library. Styling is design-token CSS in `global.css`; charts are hand-rolled
  SVG.
- **Comments explain _why_,** not what. Match the existing concise header-comment
  style at the top of `lib/` and plugin files.
- **Keep it accessible.** Tables use `scope`/`aria-sort`, interactive controls
  have labels — follow the patterns already in `pages/Roster.tsx`.

## Submitting changes

1. Start from an issue that says what is wrong, where, and when it is done.
2. Branch off `main`: `feat/`, `fix/`, `chore/`, `docs/`, `security/` or `ci/`, then the issue number
   and a short name.
3. Make the change; keep sample data and docs in sync if you touched the model.
4. Run `npm run typecheck` and `npm run build` — both must pass, and CI runs them too.
5. Verify `git status` shows no real data, logos, or `.env`.
6. Commit as `type: what changed`. No AI trailers.
7. Open a PR and fill in its template. Keep it to one concern; over 1,000 reviewable lines fails the
   size check.

CI labels each PR with its size and its risk. `.github/risk-paths` holds the paths behind the risk
label, and [`REVIEW.md`](REVIEW.md) the review rules. The maintainer merges.

### Screenshots on PRs

A PR that touches the site gets one comment with before and after images of the
pages it changes, on desktop and phone widths. They always show `data/sample/`,
whatever your `.env` says. A new page needs a line in
`screenshots/pages.capture.ts`. The dev-only `/admin` is not captured.

Docs are part of the change: if you alter behavior the README, `ARCHITECTURE.md`,
or `infra/README.md` describe, update them in the same PR.
