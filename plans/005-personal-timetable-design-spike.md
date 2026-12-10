# Plan 005: Define the personal timetable MVP

> **Executor instructions**: This is a design spike, not an implementation.
> Follow the steps and produce only the specified design document. If an
> operator decision is required, record it as an open question; do not invent
> a provider, storage service, parsing strategy, or product policy.
>
> **Drift check (run first)**:
> `git diff --stat f9b4eb8..HEAD -- 'apps/native/app/(tabs)/class.tsx' apps/native/data/dashboard-data.ts packages/db/src/models/classroom.model.ts packages/api/src/routers/classroom.ts`
> If any cited behavior changed, update the spec's current-state section.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW — design only; no runtime behavior changes.
- **Depends on**: none
- **Category**: direction
- **Planned at**: commit `f9b4eb8`, 2026-12-10

## Why this matters

The app presents timetable upload and daily class information, but the upload
currently retains only a temporary picker result and the dashboard is backed
by fixed examples. The classroom data model stores schedule as free-form text.
Before building persistence, parsing, or storage, decide the smallest
student-useful schedule model and an honest MVP boundary. This spike prevents
an OCR/cloud-storage project from being smuggled into a simple timetable task.

## Current state

- `apps/native/app/(tabs)/class.tsx:12-39` opens a PDF/image picker, stores the
  returned asset in component state, and displays only its filename in an
  alert. The selection is not persisted, parsed, or shown as a timetable.
- `apps/native/data/dashboard-data.ts:63-75` contains two hard-coded sample
  class sessions that the home screen currently labels as today's classes.
- `packages/db/src/models/classroom.model.ts` stores `schedule` as a string;
  the classroom create input accepts arbitrary text such as
  `Mon, Wed · 10 AM`.
- `apps/native/app/(tabs)/classroom.tsx` already supports user-owned subjects
  and displays BEU catalog entries. Any design must distinguish a curriculum
  catalog from the student's actual enrolled subjects.
- Plan 002 (`f9b4eb8`) now requires authentication for all five classroom
  operations and scopes their queries by the authenticated user's `ownerKey`.
- `docs/superpowers/specs/2026-12-09-beu-syllabus-scraper-design.md` is the
  existing sectioned Markdown design-spec exemplar. There is no
  product-wide timetable spec or ADR.

## Commands you will need

| Purpose           | Command                                                                                                                                                                                                            | Expected on success                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Patch hygiene     | `git add -N docs/superpowers/specs/2026-12-10-personal-timetable-design.md && git diff --check`                                                                                                                    | No whitespace errors on the new spec file |
| Format check      | `pnpm exec vp fmt --check docs/superpowers/specs/2026-12-10-personal-timetable-design.md`                                                                                                                          | Exit 0                                    |
| Required sections | `rg -n '^## (Problem and users\|MVP recommendation\|Data model\|Flows\|Privacy and security\|Open questions\|Acceptance criteria\|Deferred work)$' docs/superpowers/specs/2026-12-10-personal-timetable-design.md` | All eight headings appear                 |

## Scope

**In scope**:

- `docs/superpowers/specs/2026-12-10-personal-timetable-design.md` (create)

**Out of scope**:

- Any app, API, database, environment, or infrastructure change.
- OCR, file upload service, cloud storage, calendar sync, or background jobs.
- Selecting a paid email, storage, or parsing provider.

## Git workflow

- Branch: `advisor/005-personal-timetable-design-spike`.
- Match the repository's conventional commit style if asked to commit; do not
  push or open a PR unless instructed.

## Steps

### Step 1: Record the real problem and existing boundaries

Write the spec's problem statement from a student perspective. Distinguish:
the official BEU curriculum, the user's saved subjects, recurring meeting
times, and an uploaded reference file. Cite the picker-only behavior, current
free-form `schedule` field, and dashboard examples so later implementation
does not assume those are already persisted timetable data.

**Verify**: `rg -n 'picker|free-form|dashboard|ownerKey|BEU catalog' docs/superpowers/specs/2026-12-10-personal-timetable-design.md`
→ the current-state evidence is represented.

### Step 2: Recommend one minimal MVP and document trade-offs

Compare these bounded options:

- structured manual recurring sessions tied to a user's subject;
- retain a timetable image/PDF as a private reference without parsing it;
- parse PDF/image schedules automatically.

Recommend the smallest option that delivers a useful personalized “today”
view. The recommendation must cover weekdays, start/end time, room/faculty,
timezone assumptions, conflicts, no-schedule state, and how the existing
free-form field would be migrated or left backward-compatible. Explicitly
defer OCR unless evidence supports it.

**Verify**: the spec has a single recommendation, its downsides, and a named
deferred-work list; no code or provider is selected implicitly.

### Step 3: Specify ownership, file handling, and user flows

Document how records remain scoped to the authenticated user (`ownerKey`),
what file types/sizes are accepted if attachment is in the MVP, whether files
are local-only or server-stored, access/retention expectations, and what the
app does on picker cancellation, upload failure, empty data, or parse failure.
If private server storage is required, mark the storage-provider decision as
open rather than proposing a public bucket.

**Verify**: `rg -n '^## (Data model|Flows|Privacy and security|Open questions)$' docs/superpowers/specs/2026-12-10-personal-timetable-design.md`
→ all required sections exist and ownership/privacy decisions are explicit.

### Step 4: Make the spike reviewable

Add concrete acceptance criteria and an implementation boundary. Include the
minimum API/data changes, native screens affected, migration considerations,
and tests required for a later implementation. List open decisions that need
the maintainer rather than the executor.

**Verify**: all eight required headings are present,
`git add -N docs/superpowers/specs/2026-12-10-personal-timetable-design.md && git diff --check`
reports no whitespace errors, and
`pnpm exec vp fmt --check docs/superpowers/specs/2026-12-10-personal-timetable-design.md`
exits 0.

## Test plan

- No runtime tests: this plan writes a design spec only.
- The spec must define later regression checks for account isolation,
  recurring schedule boundaries, empty days, file constraints (if applicable),
  and failure states.
- Validation is document structure plus review of each acceptance criterion
  against the current files listed above.

## Done criteria

- [ ] The new spec recommends one bounded MVP and records alternatives.
- [ ] Manual scheduling and upload/parse are not conflated.
- [ ] Data ownership, file privacy, failures, and migration are addressed.
- [ ] OCR/cloud storage remain deferred unless an explicit decision brings
      them into scope.
- [ ] The required headings and `git diff --check` pass.
- [ ] No files outside the Scope list are modified.
- [ ] `plans/README.md` status row updated.

## STOP conditions

- The maintainer has already selected a timetable model or storage provider in
  a newer product spec/ADR. Reconcile this spike with that decision.
- A secure upload design cannot be stated without selecting a storage
  provider. Leave it as an open decision; do not make the bucket public or
  place file contents in MongoDB without a deliberate choice.
- Existing production data depends on parsing the free-form schedule field.
  Document the migration constraint and stop before proposing destructive
  conversion.

## Maintenance notes

- A later implementation must align classroom records, dashboard “today”
  calculations, and catalog enrollment without treating all curriculum
  courses as personally selected.
- Revisit file parsing only after a real schedule corpus and failure-rate
  measurements are available.
