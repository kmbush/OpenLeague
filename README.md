# OpenLeague

A platform-agnostic fantasy football **league history** site. It tracks your members, champions, finances, and milestones across every season — no matter how many times you jumped from ESPN to Yahoo to Sleeper along the way.

It's a fully static site (deploy it anywhere), all data lives in flat, hand-editable JSON, and every stat on the site is **derived** from that data — nothing is hardcoded. There's even a local-only admin UI so you never have to touch raw JSON if you don't want to.

**Fork it, swap in your league's history, and make the trophy wall yours.** MIT licensed.

## Features

| Page | What it shows |
| --- | --- |
| **Landing** | League summary plus a vertical timeline of every notable event (founding, platform moves, rule changes, milestones). |
| **Roster** | The all-time manager registry — a sortable, filterable table of career stats with championship and Sacko trophies shown inline. |
| **History** | A champions "hall of fame" wall, a Sacko "wall of shame," and a year-by-year results table. |
| **Finances** | A per-manager profit-and-loss leaderboard with ROI, plus hand-rolled SVG charts for buy-in growth and cumulative prize pool. |

Every number is computed from the JSON at load time. Update the data, and the whole site updates with it.

### What it looks like

A dark, cool "Alpine Lake" record book. The **Landing** page leads with a summary strip (seasons played, active members, current buy-in, total prize money distributed) above a vertical timeline. The **Roster** is a sortable career table with inline 🏆 championship and 🔥 season-high-scorer glyphs, a 💩 Sacko King mark, and active-managers-first ordering. **History** stacks a champions "hall of fame" wall over a Sacko "wall of shame" and a year-by-year results grid. **Finances** ranks managers by net profit/ROI beside two hand-rolled SVG charts (buy-in growth, cumulative prize pool). Type is **Archivo** for display/body and **JetBrains Mono** for numerals, labels, and tags — the whole palette re-skins from three hex values.

> **Screenshots:** _add yours here once deployed_ — e.g. `docs/screenshots/landing.png`, `roster.png`, `history.png`, `finances.png`.

### Tech stack

Vite + React 18 + TypeScript, React Router 6. No CSS framework (custom design-token CSS) and no chart library (charts are hand-rolled SVG). Requires **Node 20+** and npm.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173 — sample data + the admin UI
npm run build      # production static build in dist/ (sample data)
npm run build:real # production build using YOUR real data in /data
npm run preview    # preview the built site
npm run typecheck  # type-check without emitting
```

Out of the box, with zero configuration, the site uses the committed **sample data** — so a fresh clone just works. When you're ready, point it at your own data (next section).

## Sample vs. real data (the privacy model)

This is the most important thing to understand before you make it your own.

| | Location | Tracked in git? | Contents |
| --- | --- | --- | --- |
| **Sample data** | `/data/sample/` | Yes — ships in the public repo | Fake placeholder data: 16 all-time managers (10 featured), 11 seasons (2015–2025) |
| **Your real data** | `/data/` | **No — gitignored** | Your league's actual history |

Only `/data/sample/` is tracked. Everything else in `/data/` is ignored by git (see `.gitignore`), so your real league data is **never committed** and never ends up in the public fork.

### Choosing which data to build

Two environment variables control the source:

- `VITE_USE_REAL_DATA` — unset/`false` → sample data (default); `true` → your real data
- `OPENLEAGUE_DATA_DIR` — where your real data lives. Defaults to `./data`, but can point **anywhere**, including a standalone repo outside the project (absolute path recommended). Only applies when `VITE_USE_REAL_DATA=true`.

Copy `.env.example` to `.env` and set them, or pass inline:

```bash
VITE_USE_REAL_DATA=true npm run build
# or, with data kept outside the project:
OPENLEAGUE_DATA_DIR=/home/you/leagues/your-league-data npm run build:real
```

The `npm run build:real` script sets `VITE_USE_REAL_DATA=true` for you (and respects `OPENLEAGUE_DATA_DIR` from your environment / `.env`).

### Starting your own league

1. Put your five JSON files where your real data will live — either `./data`, or a folder outside the project that you point `OPENLEAGUE_DATA_DIR` at (see [Backing up your real data](#backing-up-your-real-data)). Copy `/data/sample/*` as a starting point.
2. Edit them — by hand, or through the [admin UI](#admin-interface-local-only). To edit **real** data in the admin, run `VITE_USE_REAL_DATA=true npm run dev` (plain `npm run dev` edits the sample).
3. Commit the change to your private data repo.
4. Build with `npm run build:real`.

### What stays private

Rule of thumb: **real names, finances, and logo → `/data/` (plus a private backup repo). The public repo and `/data/sample/` stay fake.** Nothing real should ever land in the public repo.

- **`legal_name`** is **stripped (blanked) from the production bundle at build time** by the `public-data` Vite plugin — it never ships to the public site, in dev or prod. It exists only for your own reference in the local admin. The public site only ever shows `display_name` (e.g. `Dylan R.`).
- **Real logo files** (`public/assets/logo*.svg`) are **gitignored** and kept local. The committed sample uses the styled-wordmark fallback (`logo_url: null`), so a fresh public clone never publishes a real brand mark. Drop your own logo into `public/assets/` and point `logo_url` at it in your `/data/league.json`.
- **The browser-tab favicon** is a committed generic placeholder (`public/favicon.svg`); the site swaps it to `league.favicon_url` at runtime. Point that at a local (gitignored) icon — e.g. `public/assets/logo-favicon.svg` — so your brand mark shows in the tab without shipping in the public repo.
- **Finances, real timeline details, everything else real** live in `/data/`, which is gitignored.

### Backing up your real data

Your real data isn't in the public repo, so it needs its own home. **Recommended: keep it as a standalone _private_ git repo in its own folder, outside this project**, and point `OPENLEAGUE_DATA_DIR` at it. Clean separation — no repo nested inside another — and full version history + off-machine backup for your names, finances, and logo.

```bash
# somewhere outside this project:
git clone git@github.com:you/your-league-data.git   # a PRIVATE repo
cd your-league-data                                  # holds league.json, managers.json, …

# then, in this project's .env:
#   VITE_USE_REAL_DATA=true
#   OPENLEAGUE_DATA_DIR=/absolute/path/to/your-league-data
```

Whenever you edit real data, commit it in that repo. To deploy, `npm run build:real` reads straight from it.

> Prefer to keep data inside the project instead? You can — `./data` is the
> default and is gitignored. But a separate external repo avoids nesting one git
> repo inside another, which is why it's the recommendation.

Commit here every time you edit real data (typically once or a few times a year).

## Data model

Your league lives in five JSON files under `/data/sample/` (or `/data/` for real data).

### `league.json`

A single object describing the league.

| Field | Type | Notes |
| --- | --- | --- |
| `name` | string | League name |
| `founded_year` | number | Year the league started |
| `city` | string | Home city |
| `state` | string | Home state |
| `logo_url` | string \| null | Logo image URL; `null` renders the name as styled text |
| `favicon_url` | string \| null (optional) | Browser-tab icon; `null`/omitted uses the committed generic placeholder (`/favicon.svg`) |
| `show_team_names` | boolean (optional) | Defaults to `true`. `false` hides all fantasy team names and strips them from the build |
| `current_platform` | string | e.g. `Sleeper` |
| `description` | string | Short blurb shown on the landing page |
| `theme` | object | `{ primary, accent, secondary }` — see [Theming](#theming) |

```json
{
  "name": "The Sample League",
  "founded_year": 2015,
  "city": "Spokane",
  "state": "WA",
  "logo_url": null,
  "favicon_url": null,
  "show_team_names": true,
  "current_platform": "Sleeper",
  "description": "A long-running fantasy football league and its permanent record book.",
  "theme": { "primary": "#2fb2bd", "accent": "#4f9e78", "secondary": "#e56a5a" }
}
```

> `logo_url` may be an absolute URL or a path served from `public/` (e.g.
> `/assets/logo-ice.svg`). Real logo files under `public/assets/logo*.svg` are
> [gitignored](#what-stays-private) and kept local. If `logo_url` is `null` —
> as in the committed sample — the league name renders as a styled wordmark
> instead, never a broken image.

### `timeline_events.json`

An array of notable events shown on the landing timeline.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Unique id |
| `year` | number | Year the event happened |
| `title` | string | Headline |
| `description` | string | One or two sentences |
| `category` | string | One of `founding`, `platform`, `rule`, `milestone`, `other` |

```json
[
  {
    "id": "evt_05",
    "year": 2015,
    "title": "Move to Yahoo",
    "description": "The league migrates from ESPN to Yahoo for its cleaner draft room.",
    "category": "platform"
  }
]
```

### `managers.json`

An array of everyone who has ever managed a team.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Unique id, referenced by seasons/results |
| `display_name` | string | Public name, `First L.` format |
| `legal_name` | string | **Admin-only**, stripped from production — never public |
| `avatar_url` | string \| null | Avatar image URL; `null` falls back gracefully |
| `join_year` | number | First season |
| `leave_year` | number \| null | Last season; `null` means still active ("present") |
| `status` | string | One of `active`, `retired` |
| `commissioner_role` | string (optional) | `commissioner` or `co-commissioner`. Shown as a label on the roster. Omit for regular managers. At most one `commissioner`; any number of `co-commissioner`s. |
| `tracked` | boolean (optional) | Defaults to `true`. Set `false` for early-era "departed" managers you want **counted** in all-time totals and the prize pool but kept **out** of the detailed Roster and Finances tables. Lets you show a curated roster while the headline counts still reflect everyone. |

```json
[
  {
    "id": "mgr_01",
    "display_name": "Marcus D.",
    "legal_name": "Marcus Delgado",
    "avatar_url": null,
    "join_year": 2015,
    "leave_year": null,
    "status": "active",
    "commissioner_role": "commissioner",
    "tracked": true
  }
]
```

### `seasons.json`

An array — one object per season the league has played.

| Field | Type | Notes |
| --- | --- | --- |
| `year` | number | Season year (unique) |
| `platform` | string | Platform used that year |
| `buy_in` | number | Dollar buy-in per manager |
| `payout_structure` | object | Map of finish-position string → dollars, e.g. `{"1":700,"2":200}` |
| `high_scorer_bonus` | number (optional) | Payout to the season-long high scorer (most points). The **winner is derived** from the highest `points_for`, so only the amount is stored. Omit if none. |
| `champion_manager_id` | string | Manager id of the winner |
| `last_place_manager_id` | string | Manager id of the Sacko |

High-scorer payouts count toward the winner's **winnings/P&L**, the season **pool** (History), and the **rake**. Weekly high-scorer payouts are stored per manager on `season_results` (see below). Keep finish payouts + high-scorer payouts summing to `buy_in × managers` and the rake stays at $0.

```json
[
  {
    "year": 2014,
    "platform": "ESPN",
    "buy_in": 40,
    "payout_structure": { "1": 205, "2": 75, "3": 40 },
    "high_scorer_bonus": 40,
    "champion_manager_id": "mgr_03",
    "last_place_manager_id": "mgr_04"
  }
]
```

### `season_results.json`

An array of per-manager, per-season results. One row for each manager in each season they played.

| Field | Type | Notes |
| --- | --- | --- |
| `season_year` | number | Season this row belongs to |
| `manager_id` | string | Which manager |
| `finish_position` | number | Final standing, `1` = champion |
| `wins` | number | Regular-season wins |
| `losses` | number | Regular-season losses |
| `ties` | number (optional) | Tie games; counts as half a win in win% |
| `points_for` | number | Total points scored |
| `points_against` | number | Total points allowed |
| `high_weeks` | number (optional) | Weeks this manager was (or tied for) the weekly high scorer |
| `weekly_bonus` | number (optional) | Dollars won from weekly high-scorer payouts (handles tie splits) |
| `team_name` | string (optional) | The manager's fantasy team name that season (shown on the History walls) |

The **season-long high scorer** (most `points_for` that year) is derived, not stored — it shows as a 🔥 icon next to the name on the Roster (like 🏆 championships), and the manager with the most last-place finishes gets a 💩 (Sacko King). Weekly high-scorer dollars roll into P&L, and the Finances table shows a **High Wks** column.

Team names can be hidden globally with `show_team_names: false` in `league.json` — handy for a public site when some team names aren't fit to publish. When hidden they're not just visually removed, they're **stripped from the build** (like `legal_name`), so they never ship.

```json
[
  {
    "season_year": 2015,
    "manager_id": "mgr_01",
    "finish_position": 1,
    "wins": 11,
    "losses": 3,
    "points_for": 1875.0,
    "points_against": 1596.8,
    "team_name": "Cedar Creek FC"
  }
]
```

### Consistency rules for hand-editors

The site derives everything from these files, so keep them internally consistent:

- Every `manager_id` referenced in `seasons.json` or `season_results.json` must exist in `managers.json`.
- Within a season, `finish_position` values are `1..N` and unique (N = number of teams that year).
- A season's `champion_manager_id` should match its `finish_position` 1 row, and `last_place_manager_id` should match the max finish position.
- Only include results for a manager within their `join_year`–`leave_year` window.
- **You don't store winnings.** Each manager's payout for a season is computed by matching their `finish_position` against that season's `payout_structure`.

## Theming

The entire site rebrands from the three hex values in `league.json`'s `theme` object:

| Token | CSS variable | Default |
| --- | --- | --- |
| `primary` | `--color-primary` | Glacier cyan `#2fb2bd` |
| `accent` | `--color-accent` | Deep pine green `#4f9e78` |
| `secondary` | `--color-secondary` | Loss/Sacko red `#e56a5a` |

These are wired into CSS custom properties at runtime (along with derived translucent `*-soft` variants), so changing the three values re-skins everything. The default is a dark, cool Pacific-Northwest **"Alpine Lake"** scheme on a near-black (`#05100f`) base, with **Archivo** (display/body) and **JetBrains Mono** (numerals, labels, tags) type.

If `logo_url` is `null` or empty, the site renders the league name as a styled wordmark — no broken image.

Want to go deeper? The rest of the chrome tokens (`bg`, layered `surface`s, `text-high/-mid/-low`, `profit`, `loss`, radii, shadows, motion) live in `src/styles/global.css`. If you keep local logo files in `public/assets/` (they're gitignored — see [What stays private](#what-stays-private)), a `logo.svg` using `currentColor` can be tinted via CSS.

## Admin interface (local only)

Available **only in dev** (`npm run dev`) at [`/admin`](http://localhost:5173/admin). It is completely excluded from production builds — dev-guarded and tree-shaken, so neither the admin bundle nor its write-to-disk API exists in `dist/`.

Plain `npm run dev` edits the **sample** data. To edit your **real** data in `/data`, start dev with the toggle: `VITE_USE_REAL_DATA=true npm run dev`. The header shows which dataset is live. After editing, commit the change to your [private data repo](#backing-up-your-real-data).

It provides CRUD forms for all five entities with validation:

- required fields and valid year ranges
- no duplicate ids or season years
- finish positions within the league's size that season
- referential integrity for champion / last-place ids

Before you save, it shows a preview of the exact JSON. Saving writes the changes back to the active data directory's JSON files on disk, via a lightweight dev-only Vite plugin that exposes `/__admin/*`. After saving, refresh the page to see the changes reflected.

> **Warning:** Run the admin only on your own machine. It can write to your data files.

## Project structure

```
data/sample/            Committed placeholder data (the five JSON files)
src/
  lib/                  types, data loader, derived stats, theme
  components/           shared UI
    charts/             hand-rolled SVG charts
  pages/                Landing, Roster, History, Finances
  admin/                dev-only admin UI (excluded from production)
  styles/               global.css (design tokens)
vite-plugins/           admin-api (dev writes), public-data (data serving)
vite.config.ts
```

For how the pieces fit together — data flow, the dev-only admin plugins, build-time privacy stripping, the theming pipeline, and deploy — see [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Deploy

It's a plain static site: `npm run build:real` bakes `/data` into `dist/`, uploaded to **AWS S3 + CloudFront**. The infrastructure is defined as Terraform in [`infra/`](infra/), and there is **no automated deploy yet** — you build and deploy **manually from your machine** (see [Roadmap](#roadmap)).

### One-time setup (do once)

1. **AWS credentials** configured locally (`aws configure` or an SSO profile) with rights to create S3 + CloudFront, and **Terraform** installed.
2. **Provision the infrastructure:**
   ```bash
   cd infra
   cp terraform.tfvars.example terraform.tfvars   # optional — defaults work (region us-west-2)
   terraform init && terraform apply
   ```
   This creates the **private S3 bucket + CloudFront** distribution, already wired with OAC (bucket stays private) and the SPA 403/404 → `/index.html` fallback — you don't configure those by hand. First CloudFront rollout takes ~5–15 min. Your site URL is `terraform output -raw site_url`. (Custom domain? Set `domain_name`/`hosted_zone_id` in `terraform.tfvars` — see [`infra/README.md`](infra/README.md).)
3. **Add your data + logo:** populate `/data` (see [Starting your own league](#starting-your-own-league)); drop your logo in `public/assets/` and set `logo_url` in `data/league.json`.

### Routine deploy (every update)

1. **Edit your data locally:** `VITE_USE_REAL_DATA=true npm run dev` → edit at `/admin` (or hand-edit `/data`).
2. **Back it up:** `cd data && git commit -am "..." && git push` (your private data repo).
3. **Deploy:**
   ```bash
   npm run deploy
   ```
   That's it. `npm run deploy` ([`scripts/deploy.sh`](scripts/deploy.sh)) runs `build:real` → `aws s3 sync dist/ --delete` → CloudFront invalidation, reading the bucket and distribution id from Terraform outputs. Live in a minute or two.

Notes:

- **Deploying is independent of pushing the public repo.** `npm run deploy` builds from your local `/data` and uploads to S3; pushing the open-source code to GitHub is a separate, optional step.
- `build:real` uses your **real** `/data` (not the sample), so `/data` must be populated or the build fails on the missing JSON.
- To tear it all down: `cd infra && terraform destroy`.

## Roadmap

Deliberately deferred, tracked as known future work (not oversights) for an open-source project where deployment is currently local/manual:

- **Automated deploys.** Planned shape: a GitHub Actions workflow living in the **private data repo** that checks out the public code, injects the private `/data` and logo, assumes an AWS role via **OIDC**, and runs `build:real` → `aws s3 sync` → CloudFront invalidation. For now this is the manual flow above.
- **Automated test suite.** Not yet implemented; correctness currently rests on the admin UI's validation and the [hand-editor consistency rules](#consistency-rules-for-hand-editors).

## Contributing

Improvements to the engine — pages, stats, admin, theming, infra — are welcome. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for dev setup, project layout, conventions, and the golden rule: **never commit real league data**. For a system-level map, see [`ARCHITECTURE.md`](ARCHITECTURE.md).

## License

[MIT](LICENSE). Fork it, ship your league's history, and keep the trophy wall alive.
