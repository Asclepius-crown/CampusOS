/**
 * Builds the compact BEU syllabus dataset bundled by the native app.
 *
 * Reads the scraped archive in `BEU_Syllabus/` and writes
 * `apps/native/data/beu-syllabus.json`, deduplicating course content that is
 * repeated across branch tracks while keeping the full branch → track →
 * semester → course navigation structure.
 *
 * Usage: node scripts/build-native-syllabus-data.ts
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type ScrapedUnit = {
  title: string;
  hours?: string | null;
  topics: string[];
};

type ScrapedElectiveOption = {
  title: string;
  code: string;
  modules?: ScrapedUnit[];
  units?: ScrapedUnit[];
};

type ScrapedCourse = {
  title: string;
  code: string;
  category: "theory" | "lab" | "elective";
  unitCount?: number;
  units?: ScrapedUnit[];
  electiveOptions?: ScrapedElectiveOption[];
};

type CreditRow = {
  title: string;
  code: string;
  l?: string;
  t?: string;
  p?: string;
  credits?: string;
};

type ScrapedSemester = {
  branch: string;
  branchSlug: string;
  track: string;
  trackSlug: string;
  semester: string;
  semesterSlug: string;
  totalCredits?: number | null;
  creditsTable?: CreditRow[];
  courses: ScrapedCourse[];
};

type IndexSemester = {
  semester: string;
  semesterSlug: string;
  url: string;
  status: string;
  courseCount: number;
  totalCredits: number | null;
};

type IndexTrack = {
  track: string;
  trackSlug: string;
  semesters: IndexSemester[];
};

type IndexBranch = {
  branch: string;
  branchSlug: string;
  tracks: IndexTrack[];
};

type IndexManifest = {
  generatedAt: string;
  sourceUrl: string;
  branches: IndexBranch[];
};

export type BeuUnit = {
  title: string;
  hours: string | null;
  topics: string[];
};

export type BeuElectiveOption = {
  title: string;
  code: string;
  units: BeuUnit[];
};

export type BeuCourse = {
  code: string;
  title: string;
  category: "theory" | "lab" | "elective";
  units: BeuUnit[];
  electiveOptions?: BeuElectiveOption[];
};

export type BeuCourseRef = {
  id: string;
  credits: number | null;
};

export type BeuSemester = {
  name: string;
  slug: string;
  totalCredits: number | null;
  courses: BeuCourseRef[];
};

export type BeuTrack = {
  name: string;
  slug: string;
  semesters: BeuSemester[];
};

export type BeuBranch = {
  name: string;
  slug: string;
  tracks: BeuTrack[];
};

export type BeuDataset = {
  generatedAt: string;
  source: string;
  sourceGeneratedAt: string;
  branches: BeuBranch[];
  courses: Record<string, BeuCourse>;
};

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const sourceRoot = join(repoRoot, "BEU_Syllabus");
const outputPath = join(repoRoot, "apps/native/data/beu-syllabus.json");

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "course"
  );
}

function normalizeCode(value: string) {
  return value
    .toUpperCase()
    .replace(/[‐‑‒–—―]/g, "-")
    .replace(/\s+/g, "");
}

function compactCode(value: string) {
  return normalizeCode(value).replace(/[^A-Z0-9]/g, "");
}

function normalizeTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseCredits(value: string | undefined) {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeUnits(units: ScrapedUnit[] | undefined): BeuUnit[] {
  return (units ?? []).map((unit) => ({
    title: unit.title,
    hours: unit.hours ?? null,
    topics: unit.topics ?? [],
  }));
}

async function readJson<T>(path: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch {
    return null;
  }
}

function buildCourseBody(course: ScrapedCourse): BeuCourse {
  const body: BeuCourse = {
    code: course.code,
    title: course.title,
    category: course.category,
    units: normalizeUnits(course.units),
  };

  if (course.electiveOptions?.length) {
    body.electiveOptions = course.electiveOptions.map((option) => ({
      title: option.title,
      code: option.code,
      units: normalizeUnits(option.units ?? option.modules),
    }));
  }

  return body;
}

// Course content is identical across many tracks (first-year courses appear in
// every branch), so deduplicate on a content hash and reference shared entries.
const courses: Record<string, BeuCourse> = {};

function internCourse(course: ScrapedCourse) {
  const body = buildCourseBody(course);
  const hash = createHash("sha1").update(JSON.stringify(body)).digest("hex").slice(0, 8);
  const id = `${slugify(course.code || course.title)}-${hash}`;

  if (!courses[id]) {
    courses[id] = body;
  }

  return id;
}

function resolveCredits(
  course: ScrapedCourse,
  creditsByCode: Map<string, CreditRow>,
  creditsByTitle: Map<string, CreditRow>,
  creditsByCompactCode: Map<string, CreditRow>,
) {
  const byCode = creditsByCode.get(normalizeCode(course.code));
  if (byCode) return parseCredits(byCode.credits);

  const byCompactCode = creditsByCompactCode.get(compactCode(course.code));
  if (byCompactCode) return parseCredits(byCompactCode.credits);

  const byTitle = creditsByTitle.get(normalizeTitle(course.title));
  if (byTitle) return parseCredits(byTitle.credits);

  return null;
}

async function main() {
  const index = await readJson<IndexManifest>(join(sourceRoot, "index.json"));

  if (!index) {
    throw new Error(`Could not read ${join(sourceRoot, "index.json")}`);
  }

  const branches: BeuBranch[] = [];
  let semesterCount = 0;
  let courseRefCount = 0;

  for (const branch of index.branches) {
    const tracks: BeuTrack[] = [];

    for (const track of branch.tracks) {
      const semesters: BeuSemester[] = [];

      for (const semester of track.semesters) {
        if (semester.status !== "ok") continue;

        const semesterPath = join(
          sourceRoot,
          branch.branchSlug,
          track.trackSlug,
          semester.semesterSlug,
          "syllabus.json",
        );
        const scraped = await readJson<ScrapedSemester>(semesterPath);

        if (!scraped) {
          throw new Error(`Missing or invalid syllabus.json at ${semesterPath}`);
        }

        const creditsByCode = new Map<string, CreditRow>();
        const creditsByCompactCode = new Map<string, CreditRow>();
        const creditsByTitle = new Map<string, CreditRow>();

        for (const row of scraped.creditsTable ?? []) {
          creditsByCode.set(normalizeCode(row.code), row);
          creditsByCompactCode.set(compactCode(row.code), row);
          creditsByTitle.set(normalizeTitle(row.title), row);
        }

        const courseRefs = scraped.courses.map((course) => {
          courseRefCount += 1;
          return {
            id: internCourse(course),
            credits: resolveCredits(course, creditsByCode, creditsByTitle, creditsByCompactCode),
          };
        });

        semesters.push({
          name: semester.semester,
          slug: semester.semesterSlug,
          totalCredits: semester.totalCredits ?? scraped.totalCredits ?? null,
          courses: courseRefs,
        });
        semesterCount += 1;
      }

      if (semesters.length > 0) {
        tracks.push({
          name: track.track,
          slug: track.trackSlug,
          semesters,
        });
      }
    }

    if (tracks.length > 0) {
      branches.push({
        name: branch.branch,
        slug: branch.branchSlug,
        tracks,
      });
    }
  }

  const dataset: BeuDataset = {
    generatedAt: new Date().toISOString(),
    source: index.sourceUrl,
    sourceGeneratedAt: index.generatedAt,
    branches,
    courses,
  };

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(dataset)}\n`, "utf8");

  const sizeMb = (Buffer.byteLength(JSON.stringify(dataset)) / 1024 / 1024).toFixed(2);

  console.log(
    `Wrote ${outputPath}\n` +
      `${branches.length} branches · ${semesterCount} semesters · ` +
      `${courseRefCount} course references · ${Object.keys(courses).length} unique courses · ${sizeMb} MB`,
  );
}

await main();
