# Plan 002: Require authentication for classroom operations

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in "STOP conditions" occurs, stop and report rather
> than improvising. When done, update the status row in `plans/README.md`.
>
> **Drift check (run first)**:
> `git diff --stat f7e7085..HEAD -- apps/web/tsconfig.json apps/native/tsconfig.json packages/config/tsconfig.base.json packages/db/src/index.ts packages/api/src/routers/classroom.ts packages/api/src/routers/classroom.test.ts`
> If an in-scope file changed, compare the excerpts below with the live code.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: MED — this removes anonymous guest access if it was intentional.
- **Depends on**: `plans/001-standardize-test-command.md`
- **Category**: security
- **Planned at**: commit `f7e7085`, 2026-12-10

## Why this matters

Every classroom operation derives its owner from the session or the literal
`"default"`. Consequently, all unauthenticated callers share one workspace and
can read or alter its subjects, active semester, and notifications. The native
app already guards its classroom UI behind a session, and the API already
provides a `protectedProcedure`; requiring that existing boundary prevents
direct unauthenticated API calls from sharing guest data.

## Current state

- `packages/api/src/routers/classroom.ts` imports `publicProcedure` and uses it
  for all five classroom operations. For example:
  ```ts
  list: publicProcedure
    // ...
    .query(async ({ ctx, input }) => {
      const ownerKey = ctx.session?.user?.id ?? "default";
  ```
  The same fallback appears in `setActiveSemester`, `createSubject`,
  `deleteSubject`, and `markNotificationsRead` (`classroom.ts:130-215`).
- `packages/api/src/index.ts:11-25` already exports `protectedProcedure`,
  which throws `UNAUTHORIZED` when `ctx.session` is absent and narrows the
  session for the handler.
- Native routes are session-guarded in `apps/native/app/_layout.tsx:50-58`.
  This is only a client navigation guard; it does not protect API calls.
- Input validation already uses Zod and should remain unchanged.
- `packages/api/src/routers/classroom.ts:11` (`"../index"`) and
  `packages/db/src/index.ts:32` (`"./models/classroom.model"`) use
  extensionless relative imports. Node v24's native TypeScript execution rejects
  those under `node --test` (`ERR_MODULE_NOT_FOUND`), and
  `packages/config/tsconfig.base.json` sets `moduleResolution: "bundler"`
  without `allowImportingTsExtensions`. All workspace packages already set
  `noEmit: true`.

## Commands you will need

| Purpose             | Command                                                                                                                                                                                      | Expected on success                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| API & DB types      | `VITE_SERVER_URL=http://localhost:3000 pnpm run check-types`                                                                                                                                 | Exit 0 (verifies `packages/api`, `packages/db`, and all consumers; the web build requires this non-secret URL in a fresh worktree)          |
| Tests               | `pnpm run test`                                                                                                                                                                              | All tests pass, including the new unauthenticated-call cases                                                                             |
| Touched-file checks | `pnpm exec vp lint && pnpm exec vp fmt --check apps/web/tsconfig.json apps/native/tsconfig.json packages/config/tsconfig.base.json packages/db/src/index.ts packages/api/src/routers/classroom.ts packages/api/src/routers/classroom.test.ts` | 0 lint errors and formatting passes on modified files (`pnpm run check` currently fails on pre-existing unformatted files outside scope) |

## Scope

**In scope**:

- `packages/config/tsconfig.base.json` (enable `allowImportingTsExtensions: true` so `node --test` and `tsc --noEmit` both accept `.ts` specifiers)
- `apps/web/tsconfig.json` (enable the same option; this app's standalone config does not extend the shared base)
- `apps/native/tsconfig.json` (enable the same option; this app extends Expo's config rather than the shared base)
- `packages/db/src/index.ts` (update `./models/classroom.model` to `./models/classroom.model.ts` for Node ESM resolution)
- `packages/api/src/routers/classroom.ts` (use `protectedProcedure` and `../index.ts` specifier)
- `packages/api/src/routers/classroom.test.ts` (create)

**Out of scope**:

- The public `healthCheck` route or unrelated public API operations.
- Authentication configuration, UI route guards, database schema, or ownership
  rules for other resources.
- Migrating/deleting existing documents whose `ownerKey` is `"default"`.

## Git workflow

- Branch: `advisor/002-classroom-authorization`.
- Match the repository's conventional commit style if asked to commit; do not
  push or open a PR unless instructed.

## Steps

### Step 1: Require a session on every classroom operation and make module specifiers Node-resolvable

Add `"allowImportingTsExtensions": true` to `packages/config/tsconfig.base.json`,
`apps/web/tsconfig.json`, and `apps/native/tsconfig.json`. The web config is
standalone and the native config extends Expo's config, so neither inherits the
shared base option.
Update `packages/db/src/index.ts` to re-export from `"./models/classroom.model.ts"`
and `packages/api/src/routers/classroom.ts` to import from `"../index.ts"`.
Change `list`, `setActiveSemester`, `createSubject`, `deleteSubject`, and
`markNotificationsRead` to use `protectedProcedure`. In each handler, derive
`ownerKey` from `ctx.session.user.id` directly; remove the `"default"`
fallback. Keep each existing Zod input schema and database filter intact.

**Verify**: `VITE_SERVER_URL=http://localhost:3000 pnpm run check-types` → exit 0.

### Step 2: Add unauthenticated caller regression tests

Create `classroom.test.ts` using `node:test` and `node:assert/strict`, matching
the scraper test style. Create a caller with a `null` session and a database
placeholder that is never touched. Assert each of the five operations rejects
with tRPC code `UNAUTHORIZED`; the middleware must reject before any model or
database method is called. Keep any placeholder local to the test and do not
add a database server or mocking dependency.

**Verify**: `pnpm run test` → all tests pass, including five unauthorized
operation assertions.

### Step 3: Check for the anonymous fallback

Confirm no classroom procedure remains public and no fallback owner remains.

**Verify**:
`rg -n 'publicProcedure|\?\? "default"' packages/api/src/routers/classroom.ts`
→ no matches. Then run `pnpm run test`, `VITE_SERVER_URL=http://localhost:3000 pnpm run check-types`, `pnpm exec vp lint`,
and `pnpm exec vp fmt --check apps/web/tsconfig.json apps/native/tsconfig.json packages/config/tsconfig.base.json packages/db/src/index.ts packages/api/src/routers/classroom.ts packages/api/src/routers/classroom.test.ts`
→ all pass.

## Test plan

- Test each operation with a missing session: list, set semester, create,
  delete, and mark notifications read.
- Assert `UNAUTHORIZED`, and ensure the test does not require MongoDB.
- Existing structural pattern: `scripts/beu-scraper/__tests__/cli.test.ts`
  imports from `node:test` and `node:assert/strict`.

## Done criteria

- [ ] All five classroom procedures use `protectedProcedure`.
- [ ] No `"default"` owner fallback remains in this router.
- [ ] Five unauthenticated regression cases pass under `pnpm run test` without a database connection.
- [ ] `VITE_SERVER_URL=http://localhost:3000 pnpm run check-types`, `vp lint` (0 errors), and `vp fmt --check` on modified files pass.
- [ ] No files outside the Scope list are modified.
- [ ] `plans/README.md` status row updated.

## STOP conditions

- A product owner confirms anonymous classroom access is required. Stop and
  ask for an explicit per-guest isolation design; do not preserve a global
  shared owner.
- The test context cannot exercise the authorization middleware without
  issuing database operations. Stop rather than connecting to a non-test
  database or adding a large test dependency.
- Any other API caller relies on anonymous access to classroom operations;
  identify the caller and report before changing behavior.

## Maintenance notes

- Any future classroom procedure that reads or writes per-user state must use
  `protectedProcedure` and scope queries by `ctx.session.user.id`.
- Review that new tests never use the production `DATABASE_URL`.
