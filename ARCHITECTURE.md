# Architecture

How OpenLeague fits together. This is a map for forkers and contributors — for
what the project _is_ and how to use it, start with the [README](README.md).

OpenLeague is a **static, single-page React app** with one governing idea: raw
league history lives in five flat JSON files, and **everything on the site is
derived from them at load time**. Nothing is hardcoded. The build stays fully
static (deployable anywhere), while a dev-only admin layer lets you edit the JSON
without touching a text editor.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture/context-dark.svg">
  <img alt="The maintainer edits and deploys OpenLeague, league members browse it. It is built from private league data that is never in this repo, and loads type from Google Fonts." src="docs/architecture/context.svg">
</picture>

The admin, the data and the build stay on the maintainer's computer. Only the built site, with its
private fields blanked, goes to AWS:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture/containers-dark.svg">
  <img alt="On the maintainer's computer, the admin reads and writes five JSON files, and the site build reads them and blanks private fields. npm run deploy puts the built site in a private S3 bucket, which league members reach through CloudFront." src="docs/architecture/containers.svg">
</picture>

Both are drawn from the `.d2` files in `docs/architecture/`. After changing one, run
`scripts/ci/diagrams.sh render`; CI fails if a picture doesn't match its source.

## Data flow

```
data/<active>/*.json
      │
      │  Vite `@data` alias  +  virtual: modules (privacy stripping)
      ▼
src/lib/data.ts ── loads & sorts ──► the single typed `data: LeagueData`
      │
      ▼
src/lib/stats.ts ── pure derive fns ──► careers, finances, leaderboards, rake, …
      │
      ▼
src/pages/*  (Landing · Roster · History · Finances)  render from those
```

- **`src/lib/types.ts`** — the hand-editable JSON shapes (`League`, `Manager`,
  `Season`, `SeasonResult`, `TimelineEvent`) plus `LeagueData`. Single source of
  truth for the data model; the README's data-model tables mirror it.
- **`src/lib/data.ts`** — imports each JSON file, normalizes (sorts seasons and
  timeline by year), and exports one `data` object plus manager lookups. Written
  to never throw on empty arrays, so a fresh/empty real-data dir still boots.
- **`src/lib/stats.ts`** — pure functions that turn `data` into everything the
  pages show: career W-L-T and win% (ties = half a win), championship/Sacko
  counts, season high-scorer titles (derived from the highest `points_for`),
  P&L (buy-ins, finish payouts, weekly + season high-scorer bonuses, net, ROI),
  house rake, buy-in growth, and cumulative prize pool. Every division is
  guarded; aggregations use intermediate `Map`s for single O(n) passes.
- **`src/pages/*`** — presentation only. They call stats functions and render;
  no business logic lives in components.

## Which data is active

Resolved in [`vite.config.ts`](vite.config.ts) from the environment:

| `VITE_USE_REAL_DATA` | `OPENLEAGUE_DATA_DIR` | Active data dir |
| --- | --- | --- |
| unset / `false` (default) | (ignored) | `data/sample/` (committed fake data) |
| `true` | unset | `data/` |
| `true` | absolute path | that path — can live **outside** the repo |

The resolved directory is wired in two places that must agree:

- **`@data` alias** → the active dir, so `import league from '@data/league.json'`
  resolves correctly.
- **The Vite plugins** below, which read the same dir from disk.

`__USE_REAL_DATA__` is injected via `define` and surfaced in the UI so it's
obvious which dataset is live. (Note: `tsconfig.app.json` statically maps
`@data/*` → `data/sample/*` purely so the type-checker can resolve JSON imports;
the _runtime_ source is always the Vite-resolved dir.)

## Build-time privacy stripping — `vite-plugins/public-data.ts`

Some fields exist only for the maintainer and must never reach the deployed
bundle. This plugin exposes public-safe copies as **virtual modules**, and
`data.ts` imports those instead of the raw JSON:

| Virtual module | Source | Stripped |
| --- | --- | --- |
| `virtual:openleague/public-managers` | `managers.json` | `legal_name` blanked |
| `virtual:openleague/public-season-results` | `season_results.json` | `team_name` blanked when `league.show_team_names === false` |

Because the stripping happens at module-load time, the private values are gone in
**both dev and prod** builds — they physically aren't in the bundle. The admin
still edits the real values because it reads them straight from disk over the
dev-only API (below), not through these virtual modules.

## Dev-only admin — `vite-plugins/admin-api.ts` + `src/admin/`

The admin is a nested React app mounted at `/admin/*`, and a tiny REST API that
backs it:

- **Tree-shaken out of production.** `App.tsx` only lazy-imports the admin under
  `import.meta.env.DEV`, which is statically `false` in prod — so the whole
  `src/admin/` subtree drops out of `dist/`.
- **API is dev-only too.** `adminApiPlugin` attaches middleware in
  `configureServer` (Vite calls that for `vite` dev only) and is additionally
  `apply: 'serve'`. Nothing — including its write-to-disk capability — ships in
  the production bundle.
- **Endpoints** (all under `/__admin/`): `GET /meta` reports the active data dir;
  `GET /data/:entity` returns a file's current JSON; `PUT /data/:entity`
  overwrites it. `src/admin/api.ts` holds the typed fetch wrappers.
- **Validation.** `src/admin/validation.ts` gates saves: required fields, valid
  year ranges, unique ids/season years, finish positions within a season's size,
  and referential integrity for champion / last-place / manager ids. Editors
  show a JSON preview before writing.

## Theming pipeline

1. Author sets three hex values in `league.json` → `theme { primary, accent,
   secondary }`.
2. On mount, `App.tsx` calls `applyTheme()` from `src/lib/theme.ts` in a
   `useLayoutEffect` (runs before paint — no flash of unthemed color).
3. `theme.ts` writes `--color-primary/-accent/-secondary` onto `:root` and
   derives translucent `*-soft` variants. Invalid hex is skipped, never thrown.
4. The rest of the design tokens (backgrounds, surfaces, text tiers, radii,
   shadows, motion) live in `src/styles/global.css` and consume those variables.

`App.tsx` also sets `document.title` to the league name and swaps the tab favicon
to `league.favicon_url` when set (the committed `favicon.svg` is a generic
placeholder, so a real brand mark stays out of the public repo).

## Deploy pipeline

Plain static hosting on **AWS S3 + CloudFront**, provisioned by Terraform.

```
npm run deploy  (scripts/deploy.sh)
  ├─ npm run build:real      # VITE_USE_REAL_DATA=true → bakes real /data into dist/
  ├─ terraform output        # read bucket + distribution_id from infra/
  ├─ aws s3 sync dist/       # pass 1: hashed assets, 1-yr immutable cache
  │  aws s3 sync dist/       # pass 2: *.html, no-cache
  └─ aws cloudfront create-invalidation /*
```

The infrastructure (private S3 bucket, CloudFront with OAC, SPA 403/404 →
`/index.html` fallback, optional ACM + Route53 custom domain) is defined in
[`infra/`](infra/) — see [`infra/README.md`](infra/README.md). CI only
checks PRs; deploys run locally. The planned automation lives in the README
[roadmap](README.md#roadmap).

## Conventions

- **TypeScript strict**, plus `noUnusedLocals` / `noUnusedParameters` /
  `noFallthroughCasesInSwitch`. `npm run typecheck` must stay clean.
- **Imports:** `@/` → `src/`, `@data/` → the active data dir.
- **Business logic in `src/lib`, never in components.** Pages call stats
  functions and render.
- **No runtime deps beyond React + React Router.** No CSS framework (custom
  design-token CSS), no chart library (charts are hand-rolled SVG in
  `src/components/charts/`).
- **Derive, don't store.** If a value can be computed from the raw JSON (winnings,
  high scorers, records), compute it in `stats.ts` rather than adding a field.
