import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { parseCliArgs } from "./beu-scraper/cli.ts";
import {
  discoverBranches,
  discoverTracksAndSemesters,
} from "./beu-scraper/discover.ts";
import { extractSemesterFromPage } from "./beu-scraper/extract.ts";
import {
  hasValidSemesterOutput,
  writeRootIndex,
  writeSemesterOutput,
  writeTrackReadme,
} from "./beu-scraper/serialize.ts";
import type {
  BranchInfo,
  BranchManifestEntry,
  IndexManifest,
  ScraperOptions,
  SemesterLink,
  SemesterStatusEntry,
  SemesterSyllabus,
  TrackInfo,
  TrackManifestEntry,
} from "./beu-scraper/types.ts";

const BASE_URL = "https://www.beuconnect.in";
const RETRY_DELAYS_MS = [1000, 2000, 4000] as const;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function orderCseFirst<T extends { branchSlug?: string; slug?: string }>(
  items: T[],
): T[] {
  const isCse = (item: T) =>
    (item.branchSlug ?? item.slug ?? "").toLowerCase() === "cse";
  return [...items.filter(isCse), ...items.filter((item) => !isCse(item))];
}

async function readExistingManifest(
  outputDir: string,
): Promise<IndexManifest | null> {
  try {
    const raw = await readFile(join(outputDir, "index.json"), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      Array.isArray((parsed as IndexManifest).branches)
    ) {
      return parsed as IndexManifest;
    }
    return null;
  } catch {
    return null;
  }
}

async function readExistingSemesterStatus(
  outputDir: string,
  branchSlug: string,
  trackSlug: string,
  sem: SemesterLink,
): Promise<SemesterStatusEntry> {
  const jsonPath = join(
    outputDir,
    branchSlug,
    trackSlug,
    sem.slug,
    "syllabus.json",
  );
  const raw = await readFile(jsonPath, "utf8");
  const existing = JSON.parse(raw) as SemesterSyllabus;
  return {
    semester: existing.semester || sem.name,
    semesterSlug: existing.semesterSlug || sem.slug,
    url: existing.url || sem.url,
    status: "ok",
    courseCount: existing.courses.length,
    totalCredits: existing.totalCredits ?? null,
  };
}

async function scrapeSemesterWithRetry(
  page: Page,
  branch: BranchInfo,
  track: TrackInfo,
  sem: SemesterLink,
  outputDir: string,
): Promise<SemesterStatusEntry> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      await page.goto(sem.url, { waitUntil: "networkidle", timeout: 30000 });
      await page
        .waitForSelector("table, .space-y-6 > div", { timeout: 5000 })
        .catch(() => {});

      const syllabus = await extractSemesterFromPage(page, {
        branch: branch.name,
        branchSlug: branch.slug,
        track: track.name,
        trackSlug: track.slug,
        semester: sem.name,
        semesterSlug: sem.slug,
        url: sem.url,
      });

      if (!syllabus) {
        console.warn(
          `[unavailable] ${branch.slug}/${track.slug}/${sem.slug} (${sem.url})`,
        );
        return {
          semester: sem.name,
          semesterSlug: sem.slug,
          url: sem.url,
          status: "unavailable",
          courseCount: 0,
          totalCredits: null,
        };
      }

      await writeSemesterOutput(outputDir, syllabus);
      console.log(
        `[ok] ${branch.slug}/${track.slug}/${sem.slug}: ${syllabus.courses.length} courses, ${syllabus.totalCredits ?? "N/A"} credits`,
      );
      return {
        semester: syllabus.semester,
        semesterSlug: syllabus.semesterSlug,
        url: syllabus.url,
        status: "ok",
        courseCount: syllabus.courses.length,
        totalCredits: syllabus.totalCredits,
      };
    } catch (error) {
      lastError = error;
      if (attempt < RETRY_DELAYS_MS.length) {
        const delayMs = RETRY_DELAYS_MS[attempt];
        console.warn(
          `[retry ${attempt + 1}/${RETRY_DELAYS_MS.length}] ${branch.slug}/${track.slug}/${sem.slug} after ${delayMs}ms: ${error instanceof Error ? error.message : String(error)}`,
        );
        await sleep(delayMs);
      }
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : String(lastError);
  console.error(
    `[error] ${branch.slug}/${track.slug}/${sem.slug}: ${message}`,
  );
  return {
    semester: sem.name,
    semesterSlug: sem.slug,
    url: sem.url,
    status: "error",
    courseCount: 0,
    totalCredits: null,
    error: message,
  };
}

async function processTrackSemesters(
  browser: Browser,
  branch: BranchInfo,
  track: TrackInfo,
  semesters: SemesterLink[],
  options: ScraperOptions,
): Promise<SemesterStatusEntry[]> {
  if (semesters.length === 0) return [];

  const results = new Array<SemesterStatusEntry>(semesters.length);
  let nextIndex = 0;
  const workerCount = Math.min(options.concurrency, semesters.length);

  const worker = async (): Promise<void> => {
    const page = await browser.newPage();
    try {
      while (true) {
        const index = nextIndex;
        nextIndex += 1;
        if (index >= semesters.length) break;

        const sem = semesters[index];
        if (
          !options.force &&
          (await hasValidSemesterOutput(
            options.outputDir,
            branch.slug,
            track.slug,
            sem.slug,
          ))
        ) {
          console.log(
            `[cached] ${branch.slug}/${track.slug}/${sem.slug}`,
          );
          results[index] = await readExistingSemesterStatus(
            options.outputDir,
            branch.slug,
            track.slug,
            sem,
          );
          continue;
        }

        results[index] = await scrapeSemesterWithRetry(
          page,
          branch,
          track,
          sem,
          options.outputDir,
        );
      }
    } finally {
      await page.close();
    }
  };

  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

function mergeSemesters(
  existing: SemesterStatusEntry[],
  updated: SemesterStatusEntry[],
): SemesterStatusEntry[] {
  const bySlug = new Map(updated.map((s) => [s.semesterSlug, s]));
  const merged = existing.map((s) => bySlug.get(s.semesterSlug) ?? s);
  const existingSlugs = new Set(existing.map((s) => s.semesterSlug));
  for (const sem of updated) {
    if (!existingSlugs.has(sem.semesterSlug)) {
      merged.push(sem);
    }
  }
  return merged;
}

function mergeManifest(
  existing: IndexManifest | null,
  scrapedBranches: BranchManifestEntry[],
  options: ScraperOptions,
): IndexManifest {
  const isFiltered = options.branches !== null || options.semesters !== null;
  if (!isFiltered || !existing) {
    return {
      generatedAt: new Date().toISOString(),
      sourceUrl: BASE_URL,
      branches: orderCseFirst(scrapedBranches),
    };
  }

  const mergedBranches = existing.branches.map((branch) => ({
    ...branch,
    tracks: branch.tracks.map((track) => ({
      ...track,
      semesters: [...track.semesters],
    })),
  }));

  for (const scrapedBranch of scrapedBranches) {
    const existingBranchIdx = mergedBranches.findIndex(
      (b) => b.branchSlug === scrapedBranch.branchSlug,
    );

    if (existingBranchIdx === -1) {
      mergedBranches.push(scrapedBranch);
      continue;
    }

    if (options.semesters === null) {
      mergedBranches[existingBranchIdx] = scrapedBranch;
      continue;
    }

    const existingBranch = mergedBranches[existingBranchIdx];
    for (const scrapedTrack of scrapedBranch.tracks) {
      const existingTrackIdx = existingBranch.tracks.findIndex(
        (t) => t.trackSlug === scrapedTrack.trackSlug,
      );
      if (existingTrackIdx === -1) {
        existingBranch.tracks.push(scrapedTrack);
      } else {
        existingBranch.tracks[existingTrackIdx] = {
          ...scrapedTrack,
          semesters: mergeSemesters(
            existingBranch.tracks[existingTrackIdx].semesters,
            scrapedTrack.semesters,
          ),
        };
      }
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    sourceUrl: BASE_URL,
    branches: orderCseFirst(mergedBranches),
  };
}

async function main(): Promise<void> {
  const options = parseCliArgs(process.argv.slice(2));
  const existingManifest =
    options.branches !== null || options.semesters !== null
      ? await readExistingManifest(options.outputDir)
      : null;

  const browser = await chromium.launch({ headless: true });

  try {
    const discoveryPage = await browser.newPage();
    let branches: BranchInfo[];
    try {
      branches = await discoverBranches(discoveryPage, BASE_URL);
      if (options.branches) {
        const allowed = new Set(options.branches);
        branches = orderCseFirst(
          branches.filter((b) => allowed.has(b.slug.toLowerCase())),
        );
      }
    } finally {
      await discoveryPage.close();
    }

    console.log(
      `Discovered ${branches.length} branch(es): ${branches.map((b) => b.slug).join(", ")}`,
    );

    const branchEntries: BranchManifestEntry[] = [];

    for (const branch of branches) {
      const trackDiscoveryPage = await browser.newPage();
      let tracks: TrackInfo[];
      try {
        tracks = await discoverTracksAndSemesters(
          trackDiscoveryPage,
          branch,
          BASE_URL,
        );
      } finally {
        await trackDiscoveryPage.close();
      }

      console.log(
        `Branch ${branch.slug}: ${tracks.length} track(s) (${tracks.map((t) => t.slug).join(", ")})`,
      );

      const trackEntries: TrackManifestEntry[] = [];

      for (const track of tracks) {
        const filteredSemesters = options.semesters
          ? track.semesters.filter((sem) =>
              options.semesters!.includes(sem.slug.toLowerCase()),
            )
          : track.semesters;

        const semesterStatuses = await processTrackSemesters(
          browser,
          branch,
          track,
          filteredSemesters,
          options,
        );

        const existingTrack = existingManifest?.branches
          .find((b) => b.branchSlug === branch.slug)
          ?.tracks.find((t) => t.trackSlug === track.slug);
        const readmeSemesters =
          options.semesters !== null && existingTrack
            ? mergeSemesters(existingTrack.semesters, semesterStatuses)
            : semesterStatuses;

        await writeTrackReadme(
          options.outputDir,
          branch.name,
          branch.slug,
          track.name,
          track.slug,
          readmeSemesters,
        );

        trackEntries.push({
          track: track.name,
          trackSlug: track.slug,
          semesters: semesterStatuses,
        });
      }

      branchEntries.push({
        branch: branch.name,
        branchSlug: branch.slug,
        tracks: trackEntries,
      });
    }

    const manifest = mergeManifest(existingManifest, branchEntries, options);
    await writeRootIndex(options.outputDir, manifest);
    console.log(
      `Wrote ${join(options.outputDir, "index.json")} and ${join(options.outputDir, "README.md")}`,
    );
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error("Fatal scraper error:", error);
  process.exitCode = 1;
});
