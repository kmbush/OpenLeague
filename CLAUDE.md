# OpenLeague

A static site that shows a fantasy football league's history, for anyone to fork and fill with their own
league's data. Vite, React and TypeScript, hosted on S3 and CloudFront with Terraform.

For any agent working here. It holds what reading the code won't tell you. The map is `ARCHITECTURE.md`;
conventions are in `CONTRIBUTING.md`.

## Checks

Run all of these before calling anything done. CI runs the same ones.

```sh
npm run typecheck
VITE_USE_REAL_DATA=false npm run build
scripts/ci/diagrams.sh check
```

There are no tests or linter yet, so also look at every page you changed.

## Invariants

- **Public code, private data.** Only `data/sample/` is tracked, and everything in it is made up. A real
  name, figure, team name or logo in a commit is public for good, even after a revert.
- **Never open real league data:** other files in `data/`, the folder `OPENLEAGUE_DATA_DIR` names, `.env`,
  or a `dist/` you didn't build yourself.
- **Private fields never reach the bundle.** `legal_name` always, and `team_name` when the league hides it,
  are blanked in `vite-plugins/public-data.ts`. Import managers and results through its virtual modules,
  never from `@data`.
- **The admin stays out of production.** Its code lives in `src/admin/`, loaded only under
  `import.meta.env.DEV`, and its write API only in the dev server.
- **The maintainer deploys.** `npm run deploy`, `npm run build:real` and `terraform apply` are theirs.

## Things that mislead

- `npm run dev` and `npm run build` use real data if `.env` says so, and the admin then writes to it.
  Put `VITE_USE_REAL_DATA=false` in front.
- Only managers and results are stripped. A private field added to the league, seasons or timeline files
  ships as is until it gets a virtual module too.
- `tsconfig.app.json` always points `@data` at the sample. That is for type checking; Vite picks the data.

## Working here

- Every change starts from an issue and lands through a PR. The maintainer merges.
- Each branch keeps `docs/worklog/<issue>-<slug>.md`, with its next action first.
- A decision that crosses a boundary gets a file in `docs/adr/` first.
- Write "the maintainer", never a name. No AI trailers or session links in commits or PRs.
