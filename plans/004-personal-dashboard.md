# Plan 004: Use personal classroom data on the dashboard

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in "STOP conditions" occurs, stop and report rather
> than improvising. When done, update the status row in `plans/README.md`.
>
> **Drift check (run first)**:
> `git diff --stat f7e7085..HEAD -- 'apps/native/app/(tabs)/index.tsx' apps/native/data/dashboard-data.ts`
> If an in-scope file changed, compare the excerpts below with the live code.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED — avoid silently dropping useful dashboard content.
- **Depends on**: `plans/001-standardize-test-command.md`
- **Category**: bug
- **Planned at**: commit `f7e7085`, 2026-12-10

## Why this matters

The signed-in home screen currently displays the same hard-coded courses and
“Today's Classes” for every account. Those names, instructors, rooms, and
times are not sourced from the signed-in student's classroom records. Replace
fabricated personal data with the existing user-scoped classroom query and an
honest empty state. Do not infer class times from the current free-form
schedule string.

## Current state

- `apps/native/app/(tabs)/index.tsx:9,15-19,29-46` imports `courses` and
  `todaysClasses` from `@/data/dashboard-data`, declares an unused `isPending`
  binding (currently flagged by `vp lint`), falls back to hardcoded `"Amit"` /
  `"AR"` when `session?.user?.name` is absent, and shows a “details are coming
  soon” alert.
- `apps/native/data/dashboard-data.ts:28-34,36-61,63-75` defines a sample
  `student` object (“Amit Raj”), the same four example courses, and two sample
  class sessions for every user.
- `apps/native/components/dashboard/dashboard-header.tsx` labels its numeric
  prop as classes scheduled today. Once the fake timetable is removed, that
  summary must describe the enrolled courses actually rendered instead.
- `apps/native/components/dashboard/course-section.tsx` renders an empty
  horizontal `ScrollView` (`"0 courses"`) when passed `[]`, so empty, loading,
  and error states should be rendered in `index.tsx` without modifying
  `course-section.tsx`.
- The real classroom screen already queries
  `trpc.classroom.list.queryOptions(...)` (`apps/native/app/(tabs)/classroom.tsx:141-160`).
  Its subject records include name, code, faculty, credits, schedule, and room.
- The stored `schedule` is a free-form string entered by the user
  (`classroom.tsx:280-300`); it is not safe to parse as a reliable weekday/time.
- `CourseSection` and `TodaysClasses` are existing UI components. Preserve
  their accessibility and styling conventions, but do not keep sample data as
  a fallback.

## Commands you will need

| Purpose             | Command                                                                                                                                       | Expected on success                                                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Native types        | `pnpm exec tsc --noEmit -p apps/native/tsconfig.json`                                                                                         | Exit 0                                                                                                                                         |
| Tests               | `pnpm run test`                                                                                                                               | All tests pass                                                                                                                                 |
| Touched-file checks | `pnpm run check-types && pnpm exec vp lint && pnpm exec vp fmt --check 'apps/native/app/(tabs)/index.tsx' apps/native/components/dashboard/dashboard-header.tsx apps/native/data/dashboard-data.ts` | Exit 0 on types and modified-file formatting, 0 lint errors (`pnpm run check` currently fails on pre-existing unformatted files outside scope) |
| Device smoke test   | `pnpm run dev:native`                                                                                                                         | App starts; manual signed-in checks below pass                                                                                                 |

## Scope

**In scope**:

- `apps/native/app/(tabs)/index.tsx`
- `apps/native/components/dashboard/dashboard-header.tsx` (make the header count describe rendered courses rather than classes scheduled today)
- `apps/native/data/dashboard-data.ts`
- A focused test only if a nontrivial pure mapping helper is needed.

**Out of scope**:

- Changes to the API response shape, database model, or schedule field.
- PDF/image timetable parsing or storage.
- Changes to catalog selection, classroom CRUD, or web dashboard.
- Adding a React Native testing dependency.

## Git workflow

- Branch: `advisor/004-personal-dashboard`.
- Match the repository's conventional commit style if asked to commit; do not
  push or open a PR unless instructed.

## Steps

### Step 1: Query user classroom data from the home screen

Use the existing tRPC client and `classroom.list` query from the classroom
screen. Map returned user-owned subjects to the existing `CourseSection` input
shape. Render explicit loading, error, and empty states in `index.tsx` (since
`CourseSection` renders an empty `ScrollView` when passed `[]`), and replace the
hardcoded `"Amit"` / `"AR"` session fallbacks with a generic neutral fallback
(e.g., `"Student"` / `"ST"`). Use the existing `isPending` state from
`authClient.useSession()` if needed so no unused-variable lint warning remains.
Change `DashboardHeader`'s count/label to describe the rendered enrolled
courses, not “classes today”; no structured daily schedule is available. While
the query is loading or has failed without cached data, the header must not
present an empty result as “no courses yet.”
Do not use the BEU catalog's full branch curriculum as a fallback for personal
enrollment.

**Verify**: `pnpm exec tsc --noEmit -p apps/native/tsconfig.json` → exit 0.

### Step 2: Remove the fake daily schedule

Do not pass `todaysClasses` sample rows to the home screen. Since `schedule`
is arbitrary text, either show an explicit no-schedule state or omit the
“Today's Classes” section until a structured schedule is designed. The header
must describe the rendered course count, not claim a number of today's classes.
Keep the four sample courses and sample `student` fixture out of production
fallbacks; retain any shared types (`Course`, `ClassSession`,
`DashboardNotification`) still needed by `utils/timetable.ts` and dashboard
components.

**Verify**: `rg -n 'todaysClasses|Compiler Design|Machine Learning|Course details are coming soon|Amit' 'apps/native/app/(tabs)/index.tsx' apps/native/data/dashboard-data.ts`
→ no hard-coded home sample or `"Amit"` fallback is used; inspect matches for
remaining type-only or unrelated references.

### Step 3: Verify personal and empty states

Run the app with two disposable signed-in accounts. With no saved subjects,
show an empty state and no sample classes. Add a subject for account A and
confirm it appears on A's home screen; confirm account B does not see it.
Revisit after a reload to verify the query refreshes from persisted data.

**Verify**: `pnpm run dev:native` → manual checks above pass; then run
`pnpm run test`, `pnpm run check-types`, `pnpm exec vp lint`, and
`pnpm exec vp fmt --check 'apps/native/app/(tabs)/index.tsx' apps/native/components/dashboard/dashboard-header.tsx apps/native/data/dashboard-data.ts`
→ pass.

## Test plan

- Manual smoke cases: empty account, account with one saved subject, and a
  second account with different data.
- Ensure no daily-time label is presented from a free-form schedule string.
- Do not add a component test framework for simple query wiring. If a
  nontrivial mapping function is extracted, add one `node:test` case for empty
  input and one for a saved subject.

## Done criteria

- [ ] Home courses come from the current user's classroom response.
- [ ] No static sample class or `"Amit"`/`"AR"` fallback is shown as a real student's data.
- [ ] Empty, loading, and error states are explicit.
- [ ] Header count and label describe enrolled courses rather than today's unscheduled classes.
- [ ] Header does not show the empty result during loading or an uncached query error.
- [ ] Native type check, `pnpm run check-types`, `vp lint` (0 errors), and `vp fmt --check` on modified files pass.
- [ ] Two-account manual check confirms user data stays separated.
- [ ] No files outside the Scope list are modified.
- [ ] `plans/README.md` status row updated.

## STOP conditions

- The existing classroom query cannot be called from the home route because
  the auth/session contract differs from the classroom route.
- Correctly showing “today” requires changing the API schedule model. Keep the
  honest empty state and report that larger schema change; do not parse the
  free-form field heuristically.
- A required behavior would require changes outside the Scope list.

## Maintenance notes

- If structured schedules are added later, derive “today” from that model and
  add tests for weekday, start/end boundaries, and empty days.
- Keep any personal dashboard fields tied to authenticated API data, not sample
  fixtures.
