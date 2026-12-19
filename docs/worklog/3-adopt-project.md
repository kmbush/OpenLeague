# 3 — Adopt the shared project files

**Branch:** `chore/3-adopt-project` · **Started:** 2026-12-19 · **Last touched:** 2026-12-19

## Next action

The maintainer checks the risk paths and failure list, merges, then runs the repo settings script.

## Plan

Done when the issue's list holds.

## Decisions

- 2026-12-19 — no AI review: it is opt-in and can be added later.
- 2026-12-19 — the existing `CONTRIBUTING.md` stays, with the shared steps merged into it.
- 2026-12-19 — builds set `VITE_USE_REAL_DATA=false`, because a local `.env` can point a plain build at real data.
- 2026-12-19 — the agent settings also deny deploys, real-data builds, Terraform changes and reading private data files.

## Assumptions not yet verified

## Done

- Typecheck and build pass on sample data. The built site holds none of the 16 sample legal names and no admin API.
- A made-up `.env` did switch a plain `npm run build` to its folder; `VITE_USE_REAL_DATA=false` in front overrode it.

## Not verified

- The risk label: its workflow runs from `main`, so it starts with the next PR.
