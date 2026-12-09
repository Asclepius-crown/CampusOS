# BEU Syllabus Scraper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a resumable TypeScript/Playwright scraper that extracts all BEU syllabi (all 19 branches, all specializations/tracks, all 8 semesters, starting with `cse`) from `https://www.beuconnect.in/syllabus` into `BEU_Syllabus/` as Markdown and JSON.

**Architecture:** A modular Node 24 TypeScript CLI (`scripts/scrape-beu-syllabus.ts`) backed by `scripts/beu-scraper/` modules for CLI parsing, Playwright branch/track/semester discovery, DOM extraction (credits table, theory/lab courses, elective tracks), and atomic `.md`/`.json` serialization with checkpointing.

**Tech Stack:** Node.js v24 (native TypeScript execution + `node --test`), Playwright (Chromium), `pnpm` workspace.

## Global Constraints

- Output directory MUST be `BEU_Syllabus/` at the repository root.
- Folder layout MUST be `BEU_Syllabus/<branch-slug>/<track-slug>/<semester-slug>/` with `syllabus.json`, `syllabus.md`, and `subjects/<code-or-elective>-<slug>.{json,md}`.
- Root `BEU_Syllabus/index.json` and `BEU_Syllabus/README.md` MUST summarize all branches, tracks, and semester statuses.
- Branch order MUST prioritize `cse` first when scraping all branches.
- Existing valid `syllabus.json` files MUST be skipped unless `--force` is passed.
- Transient navigation/render errors MUST be retried up to 3 times with exponential backoff (`1000ms`, `2000ms`, `4000ms`).
- All file writes MUST be atomic (write `.tmp` then `rename`).

---

## File Structure

- `package.json`: Add `playwright` devDependency and `"scrape:syllabus": "node scripts/scrape-beu-syllabus.ts"` script.
- `scripts/beu-scraper/types.ts`: Shared TypeScript interfaces (`BranchInfo`, `TrackInfo`, `CreditRow`, `UnitModule`, `ElectiveOption`, `Course`, `SemesterSyllabus`, `IndexManifest`, `ScraperOptions`).
- `scripts/beu-scraper/cli.ts`: `parseCliArgs(argv)` returning `ScraperOptions` + `slugify(input)`.
- `scripts/beu-scraper/extract.ts`: Pure DOM/HTML extraction functions (`extractSemesterFromPage(page, context)` + `parseSemesterHtml` helper testable offline against saved HTML fixtures).
- `scripts/beu-scraper/serialize.ts`: Markdown formatters (`formatSemesterMarkdown`, `formatSubjectMarkdown`, `formatRootReadme`, `formatTrackReadme`) and atomic writers (`writeSemesterOutput`, `writeRootIndex`, `hasValidSemesterOutput`).
- `scripts/beu-scraper/discover.ts`: Playwright discovery (`discoverBranches`, `discoverTracksAndSemesters`) ordering `cse` first.
- `scripts/scrape-beu-syllabus.ts`: Main orchestrator with concurrency pool, retry/backoff, checkpointing, and live execution.
- `scripts/beu-scraper/__tests__/`: Unit tests (`cli.test.ts`, `extract.test.ts`, `serialize.test.ts`) + HTML fixture (`fixtures/cse-5th-sem.html`).

---

### Task 1: Workspace Setup, Shared Types & CLI Argument Parser

**Files:**
- Modify: `package.json`
- Create: `scripts/beu-scraper/types.ts`
- Create: `scripts/beu-scraper/cli.ts`
- Test: `scripts/beu-scraper/__tests__/cli.test.ts`

**Interfaces:**
- Produces:
  - `types.ts`: `BranchInfo`, `TrackInfo`, `CreditRow`, `UnitModule`, `ElectiveOption`, `Course`, `SemesterSyllabus`, `SemesterStatusEntry`, `IndexManifest`, `ScraperOptions`
  - `cli.ts`: `parseCliArgs(argv: string[]): ScraperOptions`, `slugify(text: string): string`

- [ ] **Step 1: Write `scripts/beu-scraper/types.ts`**

```ts
export interface BranchInfo {
  slug: string;
  name: string;
  url: string;
}

export interface TrackInfo {
  slug: string;
  name: string;
  url: string;
  semesters: SemesterLink[];
}

export interface SemesterLink {
  slug: string;
  name: string;
  url: string;
}

export interface CreditRow {
  title: string;
  code: string;
  l: string;
  t: string;
  p: string;
  credits: string;
}

export interface UnitModule {
  title: string;
  hours: string | null;
  topics: string[];
}

export interface ElectiveOption {
  title: string;
  code: string;
  modules: UnitModule[];
}

export interface Course {
  title: string;
  code: string;
  category: "theory" | "lab" | "elective";
  unitCount: number;
  units: UnitModule[];
  electiveOptions?: ElectiveOption[];
}

export interface SemesterSyllabus {
  branch: string;
  branchSlug: string;
  track: string;
  trackSlug: string;
  semester: string;
  semesterSlug: string;
  url: string;
  scrapedAt: string;
  creditsTable: CreditRow[];
  totalCredits: number | null;
  courses: Course[];
}

export interface SemesterStatusEntry {
  semester: string;
  semesterSlug: string;
  url: string;
  status: "ok" | "unavailable" | "error";
  courseCount: number;
  totalCredits: number | null;
  error?: string;
}

export interface TrackManifestEntry {
  track: string;
  trackSlug: string;
  semesters: SemesterStatusEntry[];
}

export interface BranchManifestEntry {
  branch: string;
  branchSlug: string;
  tracks: TrackManifestEntry[];
}

export interface IndexManifest {
  generatedAt: string;
  sourceUrl: string;
  branches: BranchManifestEntry[];
}

export interface ScraperOptions {
  branches: string[] | null;
  semesters: string[] | null;
  force: boolean;
  concurrency: number;
  outputDir: string;
}
```

- [ ] **Step 2: Write the failing test `scripts/beu-scraper/__tests__/cli.test.ts`**

```ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseCliArgs, slugify } from "../cli.ts";

describe("cli", () => {
  it("parses default options", () => {
    const opts = parseCliArgs([]);
    assert.deepEqual(opts, {
      branches: null,
      semesters: null,
      force: false,
      concurrency: 2,
      outputDir: "BEU_Syllabus",
    });
  });

  it("parses --branch, --sem, --force, and --concurrency", () => {
    const opts = parseCliArgs([
      "--branch",
      "cse,it",
      "--sem",
      "5th-sem",
      "--force",
      "--concurrency",
      "3",
    ]);
    assert.deepEqual(opts.branches, ["cse", "it"]);
    assert.deepEqual(opts.semesters, ["5th-sem"]);
    assert.equal(opts.force, true);
    assert.equal(opts.concurrency, 3);
  });

  it("slugifies course and track titles cleanly", () => {
    assert.equal(slugify("Web Technology"), "web-technology");
    assert.equal(slugify("Core / Standard Curriculum"), "core-standard-curriculum");
    assert.equal(slugify("105506–105510"), "105506-105510");
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test scripts/beu-scraper/__tests__/cli.test.ts`
Expected: FAIL with module not found `../cli.ts`

- [ ] **Step 4: Implement `scripts/beu-scraper/cli.ts`**

```ts
import type { ScraperOptions } from "./types.ts";

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function splitCsv(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function parseCliArgs(argv: string[]): ScraperOptions {
  const options: ScraperOptions = {
    branches: null,
    semesters: null,
    force: false,
    concurrency: 2,
    outputDir: "BEU_Syllabus",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--force") {
      options.force = true;
    } else if (arg === "--branch") {
      const list = splitCsv(argv[++i]);
      if (list.length > 0) options.branches = list;
    } else if (arg === "--sem") {
      const list = splitCsv(argv[++i]);
      if (list.length > 0) options.semesters = list;
    } else if (arg === "--concurrency") {
      const parsed = Number.parseInt(argv[++i] ?? "", 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        options.concurrency = parsed;
      }
    } else if (arg === "--out") {
      const dir = argv[++i];
      if (dir) options.outputDir = dir;
    }
  }

  return options;
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test scripts/beu-scraper/__tests__/cli.test.ts`
Expected: PASS (3 tests passing)

- [ ] **Step 6: Install Playwright and add `scrape:syllabus` script to `package.json`**

Add `"scrape:syllabus": "node scripts/scrape-beu-syllabus.ts"` to `scripts` in `package.json`, then install Playwright and Chromium:
Run: `pnpm add -D -w playwright && pnpm exec playwright install chromium`

---

### Task 2: DOM Extraction & Offline Fixture Parsing

**Files:**
- Create: `scripts/beu-scraper/extract.ts`
- Create: `scripts/beu-scraper/__tests__/fixtures/cse-5th-sem.html`
- Test: `scripts/beu-scraper/__tests__/extract.test.ts`

**Interfaces:**
- Consumes: `types.ts` (`CreditRow`, `Course`, `ElectiveOption`, `UnitModule`, `SemesterSyllabus`)
- Produces:
  - `extract.ts`: `extractSemesterFromPage(page: Page, meta: { branch: string; branchSlug: string; track: string; trackSlug: string; semester: string; semesterSlug: string; url: string }): Promise<SemesterSyllabus | null>`

- [ ] **Step 1: Save a minimal representative HTML fixture in `scripts/beu-scraper/__tests__/fixtures/cse-5th-sem.html`**

Include the exact DOM structure from `beuconnect.in/syllabus/cse/5th-sem`:
- Header badge with track name (`Core / Standard Curriculum`)
- Credits Allocation Table (`<table>` with `Course Title | Code | L | T | P | Credits` and `TOTAL` row)
- One Theory course (`Web Technology`, code `105501`, `Theory Course • 6 Units`, with Unit 1 `<h4>` + `<ul><li>...</li></ul>`)
- One Elective course (`Open Elective- I`, code `ELECTIVE`, with `Available Elective Tracks & Options` and an option card `OEC CS 701` with `Module 1: Self-Analysis`)
- One Lab course (`Web Technology Lab`, code `105501P`, `Laboratory • ...`)

- [ ] **Step 2: Write the failing test `scripts/beu-scraper/__tests__/extract.test.ts`**

```ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { extractSemesterFromPage } from "../extract.ts";

describe("extractSemesterFromPage", () => {
  it("extracts credits table, theory units, elective options, and labs from DOM", async () => {
    const htmlPath = path.resolve("scripts/beu-scraper/__tests__/fixtures/cse-5th-sem.html");
    const html = await readFile(htmlPath, "utf8");

    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "domcontentloaded" });

      const result = await extractSemesterFromPage(page, {
        branch: "Computer Science & Eng.",
        branchSlug: "cse",
        track: "Core / Standard Curriculum",
        trackSlug: "core",
        semester: "5th Semester",
        semesterSlug: "5th-sem",
        url: "https://www.beuconnect.in/syllabus/cse/5th-sem",
      });

      assert.ok(result);
      assert.equal(result.totalCredits, 22);
      assert.ok(result.creditsTable.length >= 2);
      assert.equal(result.creditsTable[0].code, "105501");

      const webTech = result.courses.find((c) => c.code === "105501");
      assert.ok(webTech);
      assert.equal(webTech.category, "theory");
      assert.ok(webTech.units.length >= 1);
      assert.ok(webTech.units[0].topics.length >= 1);

      const elective = result.courses.find((c) => c.code === "ELECTIVE");
      assert.ok(elective);
      assert.equal(elective.category, "elective");
      assert.ok((elective.electiveOptions?.length ?? 0) >= 1);
    } finally {
      await browser.close();
    }
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test scripts/beu-scraper/__tests__/extract.test.ts`
Expected: FAIL with module not found `../extract.ts`

- [ ] **Step 4: Implement `scripts/beu-scraper/extract.ts`**

Use `page.evaluate(...)` to inspect:
1. Credits table (`table tbody tr`): extract `title`, `code`, `l`, `t`, `p`, `credits`; detect `TOTAL` row for `totalCredits`.
2. Course cards (`.space-y-6 > div`):
   - Header `h3` for course title, adjacent `span.font-mono` for course code, subtitle `span.text-muted-foreground` for category (`Laboratory` -> `lab`, `Available Elective Tracks` present -> `elective`, otherwise `theory`).
   - For `elective` cards: iterate option sub-cards (`h4`, `span.font-mono`, and `div.pl-3` module blocks with `p.font-medium` title and `p.text-muted-foreground` bullet-separated `•` topics).
   - For `theory` / `lab` cards: iterate `div.p-4` unit blocks (`h4` title, optional `(X Hours)` / `X hrs` regex extraction for `hours`, and `ul li` items for `topics`).
3. Return `null` if neither credits table rows nor course cards are present (unavailable semester).

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test scripts/beu-scraper/__tests__/extract.test.ts`
Expected: PASS

---

### Task 3: Atomic Markdown & JSON Serializers + Manifest Writer

**Files:**
- Create: `scripts/beu-scraper/serialize.ts`
- Test: `scripts/beu-scraper/__tests__/serialize.test.ts`

**Interfaces:**
- Consumes: `types.ts`, `cli.ts` (`slugify`)
- Produces:
  - `serialize.ts`:
    - `formatSemesterMarkdown(data: SemesterSyllabus): string`
    - `formatSubjectMarkdown(course: Course, meta: Pick<SemesterSyllabus, "branch" | "track" | "semester" | "url">): string`
    - `hasValidSemesterOutput(outputDir: string, branchSlug: string, trackSlug: string, semesterSlug: string): Promise<boolean>`
    - `writeSemesterOutput(outputDir: string, data: SemesterSyllabus): Promise<void>`
    - `writeTrackReadme(outputDir: string, branchName: string, branchSlug: string, trackName: string, trackSlug: string, semesters: SemesterStatusEntry[]): Promise<void>`
    - `writeRootIndex(outputDir: string, manifest: IndexManifest): Promise<void>`

- [ ] **Step 1: Write the failing test `scripts/beu-scraper/__tests__/serialize.test.ts`**

Test:
1. `formatSemesterMarkdown` includes branch/track/semester title, L-T-P Markdown table, and unit topics.
2. `writeSemesterOutput` creates `BEU_Syllabus/cse/core/5th-sem/syllabus.json`, `syllabus.md`, and `subjects/105501-web-technology.{json,md}` in a temp directory, and `hasValidSemesterOutput` returns `true`.
3. `writeRootIndex` creates `index.json` and `README.md`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test scripts/beu-scraper/__tests__/serialize.test.ts`
Expected: FAIL with module not found `../serialize.ts`

- [ ] **Step 3: Implement `scripts/beu-scraper/serialize.ts`**

Implement atomic write helper `writeFileAtomic(targetPath, content)` (writes `${targetPath}.tmp` then `rename`), clean GFM table/heading generators, and subject filename builder `${slugify(course.code || "subject")}-${slugify(course.title)}`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test scripts/beu-scraper/__tests__/serialize.test.ts`
Expected: PASS

---

### Task 4: Playwright Branch, Track/Specialization & Semester Discovery

**Files:**
- Create: `scripts/beu-scraper/discover.ts`

**Interfaces:**
- Consumes: `types.ts` (`BranchInfo`, `TrackInfo`, `SemesterLink`), `cli.ts` (`slugify`)
- Produces:
  - `discover.ts`:
    - `discoverBranches(page: Page, baseUrl: string): Promise<BranchInfo[]>` (orders `cse` first)
    - `discoverTracksAndSemesters(page: Page, branch: BranchInfo, baseUrl: string): Promise<TrackInfo[]>`

- [ ] **Step 1: Implement `scripts/beu-scraper/discover.ts`**

1. `discoverBranches`:
   - Navigate to `${baseUrl}/syllabus` and wait for `select option`.
   - Extract all `<option>` values and text labels from the branch `<select>`.
   - Map to `{ slug, name, url: "${baseUrl}/syllabus/${slug}" }`.
   - Sort so `slug === "cse"` is index `0`, preserving original order for the rest.
2. `discoverTracksAndSemesters`:
   - Navigate to `${baseUrl}/syllabus/${branch.slug}` and wait for main content.
   - Inspect links/buttons for curriculum tracks or specializations (e.g. `a[href*="/syllabus/${branch.slug}"]`, track selector buttons/cards). If multiple tracks exist, collect each track's `{ slug, name, url }` and its semester links (`1st-sem`..`8th-sem`).
   - If only a single default track exists (no specialization switcher), emit `{ slug: "core", name: "Core / Standard Curriculum", url: branch.url, semesters: [...] }` with `1st-sem` through `8th-sem` (or `1st-sem`..`2nd-sem` if `first-year` only has 1st/2nd, discovered from the `<select>` / quick-sem buttons on the page).

- [ ] **Step 2: Type-check `scripts/beu-scraper/discover.ts`**

Run: `node --check scripts/beu-scraper/discover.ts` (or `pnpm exec tsc --noEmit scripts/beu-scraper/*.ts` if configured, or `node scripts/beu-scraper/discover.ts` import check).

---

### Task 5: CLI Orchestrator, Smoke Run & Full Scrape

**Files:**
- Create: `scripts/scrape-beu-syllabus.ts`

**Interfaces:**
- Consumes: `cli.ts`, `discover.ts`, `extract.ts`, `serialize.ts`, `types.ts`

- [ ] **Step 1: Implement `scripts/scrape-beu-syllabus.ts`**

- Parse CLI args via `parseCliArgs(process.argv.slice(2))`.
- Launch Playwright Chromium headless browser.
- Discover branches (filtered by `options.branches` if provided, with `cse` first).
- For each branch:
  - Discover tracks & semesters (filtered by `options.semesters` if provided).
  - Process semesters with bounded concurrency (`options.concurrency`) and `withRetry(..., 3, [1000, 2000, 4000])`:
    - If `!options.force && await hasValidSemesterOutput(...)`, read existing `syllabus.json` to populate `IndexManifest` and skip network fetch.
    - Otherwise navigate with Playwright, extract via `extractSemesterFromPage`, and write via `writeSemesterOutput`. If `null`, log warning and record `status: "unavailable"`.
  - Write track `README.md` via `writeTrackReadme`.
- Write root `BEU_Syllabus/index.json` and `BEU_Syllabus/README.md` via `writeRootIndex`.

- [ ] **Step 2: Run all unit tests**

Run: `node --test scripts/beu-scraper/__tests__/*.test.ts`
Expected: All unit tests PASS.

- [ ] **Step 3: Smoke test on `cse` `5th-sem`**

Run: `pnpm scrape:syllabus -- --branch cse --sem 5th-sem`
Verify `BEU_Syllabus/cse/core/5th-sem/syllabus.json`, `syllabus.md`, and `subjects/` are generated cleanly with valid L-T-P credits and unit topics.

- [ ] **Step 4: Run full CSE scrape (all semesters & specializations)**

Run: `pnpm scrape:syllabus -- --branch cse`
Verify all CSE tracks/specializations and semesters are populated in `BEU_Syllabus/cse/`.

- [ ] **Step 5: Run full scrape for all remaining branches**

Run: `pnpm scrape:syllabus`
Verify `BEU_Syllabus/index.json` and `BEU_Syllabus/README.md` list all 19 branches, their tracks, and semester statuses.
