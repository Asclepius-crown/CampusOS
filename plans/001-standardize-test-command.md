# Plan 001: Standardize the test command

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in "STOP conditions" occurs, stop and report rather
> than improvising. When done, update the status row in `plans/README.md`.
>
> **Drift check (run first)**:
> `git diff --stat f7e7085..HEAD -- package.json README.md .github/copilot-instructions.md`
> If an in-scope file changed, compare the excerpts below with the live file.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: none
- **Category**: tests
- **Planned at**: commit `f7e7085`, 2026-12-10

## Why this matters

CampusOS has a working Node built-in test suite, but no root test script and no
test step in `pnpm run check`. The repository instructions also say there are
no test files. A standard command makes the existing regression checks
discoverable and ensures ordinary workspace checks run them.

## Current state

- The root is a pnpm 12 workspace. Its scripts currently include:
  ```json
  "check": "vp check && vp run -r check-types",
  "lint": "vp lint"
  ```
  (`package.json:9-16`)
- No root `test` script exists (`package.json:9-24`).
- The existing suite imports `describe`/`it` from `node:test` and
  `assert/strict`; tests live under `scripts/beu-scraper/__tests__/`.
  `node --test` from the repository root auto-discovers and passes all 18 tests.
- `README.md:109-121` lists the available scripts but omits tests.
- `.github/copilot-instructions.md:23` says no test runner or test files are
  configured; this is stale. There is no checked-in GitHub Actions workflow,
  so do not add a CI workflow as part of this plan.

## Commands you will need

| Purpose          | Command            | Expected on success                                                                                                                                                                                                                                                             |
| ---------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Existing suite   | `node --test`      | 18 tests pass before changes                                                                                                                                                                                                                                                    |
| Test script      | `pnpm run test`    | Same suite passes                                                                                                                                                                                                                                                               |
| Workspace checks | `pnpm run check` | Runs tests before Vite+ checks; current `vp check` fails on 499 pre-existing formatting issues |
| Type checks | `VITE_SERVER_URL=http://localhost:3000 pnpm run check-types` | Exit 0; a fresh worktree otherwise fails Varlock validation because `VITE_SERVER_URL` is unset |
| Patch hygiene    | `git diff --check` | No whitespace errors                                                                                                                                                                                                                                                            |

## Scope

**In scope**:

- `package.json`
- `README.md`
- `.github/copilot-instructions.md`

**Out of scope**:

- Adding a third-party test framework or dependency.
- Adding a GitHub Actions workflow.
- Adding application tests; plans 002–004 add focused regressions alongside
  the behavior they change.
- Changing how Vite+ formats, lints, or type-checks.

## Git workflow

- Branch: `advisor/001-standardize-test-command`.
- Match the repository's conventional commit style if asked to commit, e.g.
  `fix(classroom): ...`; do not push or open a PR unless instructed.

## Steps

### Step 1: Add a root test script and include it in `check`

Add `"test": "node --test"` to `package.json`. Update `check` so it runs
`pnpm run test` before the existing `vp check && vp run -r check-types` steps.
Preserve the existing order of Vite+ and type checks.

**Verify**: `pnpm run test` → all 18 existing tests pass.

### Step 2: Correct the two command references

Add `pnpm run test` and its purpose to the `README.md` Available Scripts list.
Replace the inaccurate statement in `.github/copilot-instructions.md` with the
actual command and clarify that the current tests cover the syllabus scraper,
not the app/auth flows.

**Verify**: `rg -n 'pnpm run test|node --test|no test files' README.md .github/copilot-instructions.md`
→ the command appears in the README and instructions; the stale claim is
absent.

### Step 3: Verify the standard check

Run the complete root check after the script change, plus targeted checks on the modified files.

**Verify**:

- `pnpm run test` → 18 Node tests pass.
- `VITE_SERVER_URL=http://localhost:3000 pnpm run check-types` → exit 0 (8/8 workspace tasks pass). The URL is a non-secret local value required by the web `.env.schema`.
- `pnpm exec vp lint` → 0 errors.
- `pnpm exec vp fmt --check package.json README.md .github/copilot-instructions.md` → exit 0 on touched files.
- `pnpm run check` → runs `pnpm run test` first, then `vp check && vp run -r check-types` (currently exits 1 only on pre-existing unformatted files outside this plan's scope, such as `BEU_Syllabus/`).

## Test plan

- No new test cases are needed for this script-only change.
- Existing pattern: `scripts/beu-scraper/__tests__/cli.test.ts` uses Node's
  built-in test runner and strict assertions.
- `node --test` was verified to discover the existing suite from the root;
  future `.test.ts` files should follow Node's built-in conventions.

## Done criteria

- [ ] `pnpm run test` exits 0 and reports all existing tests passing.
- [ ] `pnpm run check` runs `pnpm run test` before `vp check && vp run -r check-types`.
- [ ] `VITE_SERVER_URL=http://localhost:3000 pnpm run check-types`, `pnpm exec vp lint` (0 errors), and `pnpm exec vp fmt --check` on modified files pass.
- [ ] README and Copilot instructions state the correct test command.
- [ ] No files outside the Scope list are modified.
- [ ] `plans/README.md` status row updated.

## STOP conditions

- `node --test` no longer discovers all existing scraper tests.
- `pnpm run check` depends on a generated or ignored file that is absent in a
  clean checkout; report the missing prerequisite rather than adding unrelated
  setup.
- A test runner or workflow has been added by another change since this plan
  was written; reconcile before duplicating it.

## Maintenance notes

- Add any future built-in Node tests to the normal auto-discovery layout so
  `pnpm run test` continues to run them.
- Workspace packages (`packages/*`) currently use extensionless relative
  imports under `moduleResolution: "bundler"` without
  `allowImportingTsExtensions`. Any later plan adding `node:test` suites that
  import `packages/*` directly (e.g. Plans 002–003) must enable
  `allowImportingTsExtensions` and use `.ts` relative specifiers on the
  imported modules so Node's native TypeScript execution can resolve them.
- Do not describe the repository as having no tests again; be specific about
  which areas remain untested.
