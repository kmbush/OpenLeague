# 1 — Before/after screenshots on PRs

**Branch:** `ci/1-pr-screenshots` · **Started:** 2026-12-19 · **Last touched:** 2026-12-19

## Next action

Wait for CI, check its screenshot comment, then the owner merges.

## Plan

Done when the issue's list holds.

## Decisions

- 2026-12-19 — the build forces `VITE_USE_REAL_DATA=false` and each capture checks the sample league's name, so real league data can't reach an image.
- 2026-12-19 — `/admin` is left out: it is dev-only and not in the production build.
- 2026-12-19 — both sides are captured in one CI run and compared, so there are no baseline images in git. Images go to `refs/screenshots/pr-<n>`, outside every branch.
- 2026-12-19 — capture and posting are separate jobs, so packages never run beside a token that can write.
- 2026-12-19 — subpixel text smoothing is off (`--disable-lcd-text`) and differences under 1% are ignored: OpenLeague's first CI run showed two unchanged pages as changed. After both, 128 captures on two cores gave no false change.

## Assumptions not yet verified

## Done

- Two local runs gave identical images for all 8 pages.

## Not verified

- Rendering in browsers other than Chromium.
