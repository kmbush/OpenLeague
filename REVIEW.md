# Review rules

For people and AI reviewers. Review against the version on `main`, not the PR's own copy.

## What failure looks like here

- Real league data in the public repo: a name, figure, team name, logo or `.env`. A revert doesn't undo it.
- A private field in the built site: `legal_name`, or `team_name` when the league hides team names.
- The admin, or its API that writes files, in a production build or reachable from another machine.
- The S3 bucket made public, or a deploy or Terraform change that deletes or exposes the live site.
- Wrong money or records: payouts, profit and loss, win percentages or titles in `src/lib/stats.ts`.
- A fork that breaks: a data file's shape changed without the types, validation, sample and README, or a
  page that crashes on empty data.

## Findings

- Every finding names a file and line. The summary starts with a count.
- Flag the kind of bug once and list every instance. Never repost a finding.
- After round 2, review only the new diff. After round 3, stop and rethink the approach.
- Every finding is fixed, or resolved with a reason.
- A new app, data store or outside service with no change to `docs/architecture/` is Important.
- One concern per PR. A refactor mixed with a feature, or drive-by formatting, is Important.

## Tests

- Tests check behavior through public interfaces, not private details.
- Each test name states the behavior it checks.
- A changed assertion needs a stated reason. One that changes along with the source is Important
  unless the issue says the behavior should change.
- A test that is skipped, deleted or loosened needs a linked issue.
- A test that can't fail is a finding, not coverage. For each new test, name the bug it would catch.

## Paths to skip

Not reviewed line by line, and not counted by the size check (`scripts/ci/pr-size.sh`), which reads
this list: one glob per bullet, in backticks.

- `docs/worklog/**`
- `docs/architecture/*.svg`
