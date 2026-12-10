# Personal Timetable MVP Design

**Date:** 2026-12-10
**Status:** Design recommendation; maintainer decisions remain open

## Problem and users

A student needs to know which of their own classes meet today, and when and where to go. CampusOS currently has three different concepts that should not be conflated:

- **Official BEU curriculum:** catalog information; a listed subject is not proof that this student takes it.
- **Saved subjects:** user-owned classroom entries, currently associated with a semester and fields such as code, name, faculty, room, and a free-form `schedule`.
- **Recurring meetings:** actual weekly class occurrences associated with a student's saved subject. These are not currently represented as structured data.
- **Uploaded reference file:** a timetable document supplied by the student; it is not itself parsed schedule data.

Today the native Class screen opens a PDF/image picker, keeps the selected asset in component state, and shows its filename in an alert (`apps/native/app/(tabs)/class.tsx:12-39`). It does not persist or render the timetable. The dashboard's “today” classes are two hard-coded examples (`apps/native/data/dashboard-data.ts:63-75`). The classroom model stores `schedule` as a string, and the create API accepts arbitrary text (`packages/db/src/models/classroom.model.ts`; `packages/api/src/routers/classroom.ts`). Thus neither the picker nor current schedule text can reliably power a personalized daily view.

## MVP recommendation

**Recommendation:** begin with manually entered, structured weekly meetings attached to a student's saved subject, and derive “Today's classes” from those meetings. This is the smallest useful personalized view: it avoids dependence on an uploaded file, external service, OCR, or an official BEU schedule being available and accurate for an individual student.

The bounded options are:

| Option                                                                        | Benefit                                                                  | Cost / limitation                                                                                                                |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Structured manual recurring meetings tied to saved subjects (**recommended**) | Produces a useful per-student day view; works with user-maintained data. | Requires entry/edit UI and careful ownership and time handling.                                                                  |
| Retain a timetable image/PDF privately, without parsing                       | Keeps the student's original reference available.                        | Does not populate a daily class list; requires a secure storage and retention decision.                                          |
| Automatically parse timetable PDFs/images                                     | Could reduce manual entry.                                               | Layouts and scans vary; needs parsing, correction/review UX, and file handling. No evidence currently justifies this complexity. |

For the recommendation, a meeting has a weekday and local start/end time, and belongs to one of the authenticated user's saved subjects. Show the subject's existing name/code and, where present, faculty and room. Sort the day view by start time. Recommend same-day sessions only, end later than start, and a non-blocking warning for overlapping meetings; adjacent intervals where one ends exactly as another starts are not conflicts. These are proposed MVP rules, not settled product policy. Do not silently infer recurring meetings from legacy free-form text.

Show an explicit empty state when the user has no meetings for the selected day. “Today” requires a timezone and day-boundary policy; the recommendation is to use the student's configured campus/local timezone consistently for weekday selection and display, but no such setting or policy is established in the current app. Maintainers must decide the timezone source and whether the initial MVP can use a documented device-local default.

**Not recommended for this MVP:** retaining or parsing an uploaded file. OCR/parsing is deferred absent evidence that manual entry is insufficient. The current picker accepts PDF and image MIME types, but has no configured size limit or persistence contract; this spec does not turn those picker choices into an upload policy.

## Data model

**Recommended shape, subject to API/DB review:**

- Add a recurring-meeting record with an identifier, authenticated `ownerKey`, reference to a saved subject, weekday (recommend ISO 1–7), and local start/end times (recommend zero-padded `HH:mm`).
- Resolve the referenced subject only within the same `ownerKey`; never trust a client-supplied owner. Existing classroom procedures use `protectedProcedure` and derive `ownerKey` from `ctx.session.user.id` (`packages/api/src/routers/classroom.ts`). Plan 002 already establishes authenticated ownership for the classroom operations.
- Initially display faculty/room from the referenced subject's existing fields rather than duplicating them in every meeting. Whether students need per-meeting overrides is open.
- Validate the subject belongs to the caller, weekday/time values are valid, and (for the recommended same-day rule) end is later than start. Prevent cross-account reads, edits, and deletes.
- Keep BEU catalog records separate from a student's saved subjects and meetings. A catalog entry alone must not create an enrolled subject or scheduled class.

**Legacy compatibility recommendation:** preserve existing `schedule` strings during rollout; do not guess their meaning or silently discard them. Treat blank or unparseable legacy values as “no structured meetings.” A migration may add the new collection/model without rewriting old strings. Decide later whether to offer user-assisted conversion or retire the legacy field after a safe transition. No database/API implementation is part of this design spike.

## Flows

**Recommended student flow**

1. Open a saved subject and add one or more weekly meeting times; choose weekday and start/end time. Subject identity, faculty, and room come from that saved subject.
2. Review and save. Invalid times or a meeting attached to another user's subject are rejected. An overlap is disclosed as a warning under the proposed policy, not silently shifted.
3. Open the dashboard's “Today” view. Resolve the current weekday according to the timezone policy selected by maintainers, list matching meetings in start-time order, and show subject name/code plus available faculty/room.
4. If there are no meetings, show a clear “No classes scheduled” state rather than examples or a blank/error screen. Allow the student to add a meeting from an appropriate subject flow.
5. Edit/delete a meeting through an authenticated, owner-scoped operation. Empty subjects remain distinct from official catalog entries.

The recommended MVP has no timetable-file upload flow and no parsing state. In the existing picker, cancellation is already a no-op and picker exceptions show an error alert; those behaviors are not evidence of upload or persistence. If a later attachment option is approved, it needs separate pending/selected/uploaded/failed states. Empty files, unsupported type, oversize files, cancellation, upload failure, and parse failure must be handled without reporting a successful save. The supported type/size policy, local-only versus server storage, and retention are open rather than assumed here.

## Privacy and security

- Require authentication for every meeting read and write. Enforce ownership from the session's `ownerKey` in every query and validate that the associated subject has that same owner. Do not expose one student's schedule to another.
- Treat meeting times, subject details, and any future timetable document as private account data. Use existing protected API conventions; do not make a public endpoint or public file bucket.
- The recommended MVP stores structured meeting records server-side with the existing authenticated classroom data. This is a recommendation, not a deployment/storage decision; maintainers must confirm data lifecycle, deletion behavior, and whether timetable data should be retained after account or subject deletion.
- **No file storage is included in the recommendation.** If maintainers later include attachments, decide whether files are local-only or server-stored, set explicit PDF/image MIME and byte-size limits, restrict access to the owning account, and define deletion/retention. If secure server storage needs a provider, provider selection is an open decision; do not choose one or use public access.
- Do not log file contents or sensitive schedule details. No OCR/parser should receive student documents until its data handling and provider are explicitly reviewed.

## Open questions

Maintainer/product decisions before implementation:

1. What timezone identifies “today”: device-local, a user setting, or a campus timezone? How are daylight-saving changes handled?
2. Are repeated meetings limited to one weekday per record? Are overnight meetings or semester/date exceptions needed now?
3. Should overlapping meetings only warn, block saving, or be allowed without warning? Are same-subject overlaps treated differently?
4. Is faculty/room always subject-level, or can a meeting override either value?
5. Should attachment retention be excluded for the MVP as recommended, or is a private reference-file feature required? If required, decide local/server storage, permitted MIME types, maximum size, access, retention, and provider before implementation.
6. Should old free-form `schedule` text remain indefinitely, be shown as legacy reference, or be converted with student confirmation?
7. Which screen owns meeting create/edit, and should dashboard day navigation be included in the first implementation?
8. What should happen to meetings when a saved subject is deleted: cascade-delete, block deletion, or preserve an unlinked record?

## Acceptance criteria

This design spike is complete when the spec:

**Baseline validation:** The cited Class screen currently retains only the picked asset in component state; the dashboard uses fixed examples; the subject schema/API expose only free-form `schedule`; classroom procedures are authenticated and owner-scoped; and existing classroom tests check unauthenticated rejection, not meeting isolation or time rules. These observations support the gap and ownership recommendations above; the criteria below describe design coverage and later implementation checks, not functionality already delivered. Evidence: `apps/native/app/(tabs)/class.tsx:12-39`, `apps/native/data/dashboard-data.ts:63-75`, `packages/db/src/models/classroom.model.ts`, `packages/api/src/routers/classroom.ts`, and `packages/api/src/routers/classroom.test.ts`.

| Criterion                                                                                                                                      | Design coverage / current repository evidence                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Explains the student's problem and distinguishes BEU catalog, saved subjects, recurring meetings, and uploaded files.                          | **Covered** in “Problem and users”; subject and catalog distinction is carried into the model.                                                                      |
| Compares the three bounded options, makes a clearly labeled smallest-useful recommendation, and explains tradeoffs and OCR deferral.           | **Covered** in “MVP recommendation”; manual structured meetings are recommended, not presented as an implemented feature.                                           |
| Covers weekdays, start/end, faculty/room, timezone, conflicts, empty days, and compatibility with free-form schedule.                          | **Covered** across “MVP recommendation,” “Data model,” and “Flows”; unresolved policy is identified rather than silently fixed.                                     |
| Specifies authenticated ownership and, if files are in scope, private access, types/size, storage, and retention without selecting a provider. | **Covered** in “Privacy and security”; files are explicitly out of recommended MVP, with all attachment policy/provider choices open and no public bucket proposed. |
| Describes cancellation, upload failure, empty data, and parse failure states without implying current persistence.                             | **Covered** in “Flows,” with current picker behavior distinguished from proposed future attachment handling.                                                        |
| Defines a realistic implementation boundary, migration approach, open maintainer decisions, and deferred work.                                 | **Covered** in “Data model,” “Open questions,” and “Deferred work.”                                                                                                 |
| Defines later checks for account isolation, recurring time boundaries, empty days, file constraints if relevant, and failure states.           | **Covered** below; no runtime behavior is claimed as implemented by this documentation-only change.                                                                 |

**Implementation boundary (later work, not this spike):** likely requires a meeting model/validation and owner-scoped API operations in `packages/db` and `packages/api`; native subject meeting create/edit and dashboard “today” rendering; and a non-destructive transition for the legacy string. Confirm exact endpoint/UI shape after open decisions. Add later automated checks for cross-account subject/meeting access; valid weekdays and start/end boundaries including adjacent sessions and overlap; empty-day output; picker cancellation and upload/parse failure if files become in scope; and configured file type/size rejection if attachments are approved. Current classroom tests cover unauthenticated rejection, not meeting-specific isolation or time behavior (`packages/api/src/routers/classroom.test.ts`).

## Deferred work

- OCR, timetable parsing, and review/correction of extracted schedules.
- File upload, cloud storage, attachment retention, background jobs, or choosing a paid storage/parsing provider.
- Calendar synchronization, reminders, one-off/date-range exceptions, and schedule import/export.
- BEU curriculum ingestion or automatically treating catalog subjects as a student's enrolled subjects.
- Runtime/API/database/native changes and the implementation tests described above.
