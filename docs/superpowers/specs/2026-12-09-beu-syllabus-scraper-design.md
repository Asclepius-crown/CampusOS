# BEU Syllabus Scraper Design

**Date:** 2026-12-09
**Target:** `https://www.beuconnect.in/syllabus`
**Output Directory:** `BEU_Syllabus/` (repo root)
**Script Location:** `scripts/scrape-beu-syllabus.ts` + `scripts/beu-scraper/`

## 1. Overview & Goals

Scrape all Bihar Engineering University (BEU) syllabus records from `https://www.beuconnect.in/syllabus` across all 19 engineering branches, all curriculum tracks/specializations, and all 8 semesters (`1st-sem` through `8th-sem`), starting with Computer Science & Engineering (`cse`) and all its specializations.

Save the extracted data in both human-readable Markdown (`.md`) and machine-readable JSON (`.json`) formats under `BEU_Syllabus/` at the repository root.

## 2. Target Site Structure

`beuconnect.in/syllabus` is a client-rendered React + TanStack Router SPA with structured semantic HTML:
- **Branches (19):** `first-year`, `cse`, `civil`, `mechanical`, `electrical`, `ece`, `eee`, `it`, `chemical`, `mining`, `aeronautical`, `biomedical`, `fire`, `food`, `robotics`, `production`, `textile`, `biotechnology`, `vlsi`.
- **Tracks / Specializations:** Each branch page (`/syllabus/<branch>`) exposes curriculum tracks (e.g., `Core / Standard Curriculum` and any branch-specific specializations).
- **Semesters:** `1st-sem` through `8th-sem` per track.
- **Semester Page Content:**
  - Breadcrumb & header (branch name, track name, semester)
  - Credits Allocation Table (L-T-P structure: Course Title, Code, L, T, P, Credits, Total)
  - Course Cards (Theory Courses, Laboratory Courses, and Electives containing multiple Elective Tracks & Options with their own codes and modules)

## 3. Architecture & Components

The scraper will be implemented in TypeScript/Node inside the existing `pnpm` workspace, runnable via `pnpm scrape:syllabus`.

```text
scripts/
├── scrape-beu-syllabus.ts       # CLI entrypoint
└── beu-scraper/
    ├── types.ts                 # Shared TypeScript interfaces
    ├── cli.ts                   # Argument parsing (--branch, --sem, --force, --concurrency)
    ├── discover.ts              # Branch, track/specialization, and semester URL discovery
    ├── extract.ts               # Playwright DOM extraction for credits table & courses
    └── serialize.ts             # Atomic Markdown & JSON writers + index generator
```

### CLI Options
- `--branch <slugs>`: Comma-separated branch slugs (e.g., `--branch cse`). When omitted, scrapes all branches with `cse` ordered first.
- `--sem <slugs>`: Optional comma-separated semester filter (e.g., `--sem 5th-sem`).
- `--force`: Re-scrape and overwrite existing `syllabus.json` files.
- `--concurrency <n>`: Number of concurrent Playwright pages (default: `2`), with a polite delay between navigations.

### Data Flow
1. **Discover Branches:** Navigate to `/syllabus` and extract all branch slugs and display names; reorder so `cse` is first.
2. **Discover Tracks & Semesters:** For each branch, visit `/syllabus/<branch>` to collect all available curriculum tracks/specializations and their semester URLs.
3. **Extract Semester DOM:** For each `(branch, track, semester)` not already on disk (unless `--force`):
   - Navigate to the semester URL and wait for the credits table or course cards to render.
   - Parse the Credits Allocation Table (`L-T-P` rows + total credits).
   - Parse every course card: title, code, category (`theory` | `lab` | `elective`), unit/module list (`title`, `hours`, `topics[]`), and for electives, all `electiveOptions[]` (`title`, `code`, `modules[]`).
4. **Serialize:** Write `syllabus.json`, `syllabus.md`, and per-subject files under `subjects/` atomically (`.tmp` + rename). Update `BEU_Syllabus/index.json` and `BEU_Syllabus/README.md` at the end of the run.

## 4. Output Directory & Schema

```text
BEU_Syllabus/
├── README.md
├── index.json
└── <branch-slug>/
    └── <track-slug>/
        ├── README.md
        └── <semester-slug>/
            ├── syllabus.json
            ├── syllabus.md
            └── subjects/
                ├── <code-or-elective>-<slug>.json
                └── <code-or-elective>-<slug>.md
```

### Core Types (`types.ts`)
- `SemesterSyllabus`: `{ branch, branchSlug, track, trackSlug, semester, semesterSlug, url, scrapedAt, creditsTable: CreditRow[], totalCredits: number | null, courses: Course[] }`
- `CreditRow`: `{ title, code, l, t, p, credits }`
- `Course`: `{ title, code, category: "theory" | "lab" | "elective", unitCount, units: UnitModule[], electiveOptions?: ElectiveOption[] }`
- `ElectiveOption`: `{ title, code, modules: UnitModule[] }`
- `UnitModule`: `{ title, hours: string | null, topics: string[] }`

## 5. Error Handling & Resumability

- **Checkpointing:** Existing valid `syllabus.json` files are skipped on re-runs unless `--force` is set.
- **Retries:** Transient navigation or timeout errors are retried up to 3 times with exponential backoff (`1s`, `2s`, `4s`).
- **Missing/Empty Semesters:** If a branch/track does not have a semester populated on `beuconnect.in`, log a warning and record `status: "unavailable"` in `index.json` without aborting the run.
- **Atomic Writes:** Write to a temporary `.tmp` file and rename to prevent partial/corrupt output on interruption.

## 6. Verification & Execution Plan

1. **Unit Tests:** Test DOM parsing and Markdown/JSON serialization using the captured `cse/5th-sem` HTML as a fixture.
2. **Smoke Test:** Run `pnpm scrape:syllabus -- --branch cse --sem 5th-sem` and inspect the generated `BEU_Syllabus/cse/core/5th-sem/` files.
3. **CSE Full Run:** Run `pnpm scrape:syllabus -- --branch cse` to capture all CSE semesters and specializations.
4. **All Branches Run:** Run `pnpm scrape:syllabus` to scrape all remaining branches, tracks, and semesters, then verify `BEU_Syllabus/index.json` completeness.
