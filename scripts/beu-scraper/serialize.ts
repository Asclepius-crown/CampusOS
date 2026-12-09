import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { slugify } from "./cli.ts";
import type {
  Course,
  IndexManifest,
  SemesterStatusEntry,
  SemesterSyllabus,
  UnitModule,
} from "./types.ts";

/**
 * Atomically writes `content` to `targetPath` by writing to a temporary file
 * in the same directory and renaming it into place.
 */
async function writeFileAtomic(
  targetPath: string,
  content: string
): Promise<void> {
  await mkdir(dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.tmp-${process.pid}-${Date.now()}`;
  await writeFile(tmpPath, content, "utf8");
  await rename(tmpPath, targetPath);
}

function escapeTableCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

function renderUnitModules(
  modules: UnitModule[],
  headingPrefix: string
): string[] {
  const lines: string[] = [];
  for (const mod of modules) {
    const alreadyHasHours =
      Boolean(mod.hours) &&
      mod.title.toLowerCase().includes(mod.hours!.toLowerCase());
    const hoursSuffix = mod.hours && !alreadyHasHours ? ` (${mod.hours})` : "";
    lines.push(`${headingPrefix} ${mod.title}${hoursSuffix}`, "");
    for (const topic of mod.topics) {
      lines.push(`- ${topic}`);
    }
    if (mod.topics.length > 0) {
      lines.push("");
    }
  }
  return lines;
}

function renderCourseBody(course: Course, unitHeadingPrefix: string): string[] {
  const lines: string[] = [];
  if (course.units.length > 0) {
    lines.push(...renderUnitModules(course.units, unitHeadingPrefix));
  }

  if (course.electiveOptions && course.electiveOptions.length > 0) {
    for (const option of course.electiveOptions) {
      const codeSuffix = option.code ? ` (${option.code})` : "";
      lines.push(`${unitHeadingPrefix} Elective: ${option.title}${codeSuffix}`, "");
      lines.push(
        ...renderUnitModules(option.modules, `${unitHeadingPrefix}#`)
      );
    }
  }
  return lines;
}

/**
 * Formats a full semester syllabus into GitHub-Flavored Markdown.
 */
export function formatSemesterMarkdown(data: SemesterSyllabus): string {
  const lines: string[] = [
    `# ${data.branch} — ${data.semester}`,
    "",
    `- **Track:** ${data.track}`,
    `- **Total Credits:** ${data.totalCredits ?? "N/A"}`,
    `- **Source:** ${data.url}`,
    `- **Scraped At:** ${data.scrapedAt}`,
    "",
  ];

  if (data.creditsTable.length > 0) {
    lines.push(
      "## Credit Structure",
      "",
      "| Course Title | Code | L | T | P | Credits |",
      "| --- | --- | --- | --- | --- | --- |"
    );
    for (const row of data.creditsTable) {
      lines.push(
        `| ${escapeTableCell(row.title)} | ${escapeTableCell(row.code)} | ${escapeTableCell(row.l)} | ${escapeTableCell(row.t)} | ${escapeTableCell(row.p)} | ${escapeTableCell(row.credits)} |`
      );
    }
    lines.push("");
  }

  if (data.courses.length > 0) {
    lines.push("## Courses", "");
    for (const course of data.courses) {
      const codeSuffix = course.code ? ` (${course.code})` : "";
      lines.push(
        `### ${course.title}${codeSuffix}`,
        "",
        `- **Category:** ${course.category}`,
        `- **Units:** ${course.unitCount}`,
        ""
      );
      lines.push(...renderCourseBody(course, "####"));
    }
  }

  return lines.join("\n").trimEnd() + "\n";
}

/**
 * Formats an individual subject/course into GitHub-Flavored Markdown.
 */
export function formatSubjectMarkdown(
  course: Course,
  meta: Pick<SemesterSyllabus, "branch" | "track" | "semester" | "url">
): string {
  const codeSuffix = course.code ? ` (${course.code})` : "";
  const lines: string[] = [
    `# ${course.title}${codeSuffix}`,
    "",
    `- **Branch:** ${meta.branch}`,
    `- **Track:** ${meta.track}`,
    `- **Semester:** ${meta.semester}`,
    `- **Category:** ${course.category}`,
    `- **Units:** ${course.unitCount}`,
    `- **Source:** ${meta.url}`,
    "",
    ...renderCourseBody(course, "##"),
  ];

  return lines.join("\n").trimEnd() + "\n";
}

/**
 * Checks whether a semester output directory already contains a valid `syllabus.json`.
 */
export async function hasValidSemesterOutput(
  outputDir: string,
  branchSlug: string,
  trackSlug: string,
  semesterSlug: string
): Promise<boolean> {
  const jsonPath = join(
    outputDir,
    branchSlug,
    trackSlug,
    semesterSlug,
    "syllabus.json"
  );
  try {
    const raw = await readFile(jsonPath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return false;
    }
    const candidate = parsed as Record<string, unknown>;
    return (
      typeof candidate.branchSlug === "string" &&
      candidate.branchSlug.length > 0 &&
      typeof candidate.semesterSlug === "string" &&
      candidate.semesterSlug.length > 0 &&
      Array.isArray(candidate.courses)
    );
  } catch {
    return false;
  }
}

function resolveUniqueSubjectSlug(
  course: Course,
  seenCounts: Map<string, number>
): string {
  const codePart = slugify(course.code) || "subject";
  const titlePart = slugify(course.title) || "course";
  const baseSlug = `${codePart}-${titlePart}`;
  const nextCount = (seenCounts.get(baseSlug) ?? 0) + 1;
  seenCounts.set(baseSlug, nextCount);
  return nextCount === 1 ? baseSlug : `${baseSlug}-${nextCount}`;
}

/**
 * Writes `syllabus.json`, `syllabus.md`, and per-subject `{json,md}` files atomically.
 */
export async function writeSemesterOutput(
  outputDir: string,
  data: SemesterSyllabus
): Promise<void> {
  const semesterDir = join(
    outputDir,
    data.branchSlug,
    data.trackSlug,
    data.semesterSlug
  );
  const subjectsDir = join(semesterDir, "subjects");

  await writeFileAtomic(
    join(semesterDir, "syllabus.json"),
    `${JSON.stringify(data, null, 2)}\n`
  );
  await writeFileAtomic(
    join(semesterDir, "syllabus.md"),
    formatSemesterMarkdown(data)
  );

  const seenSlugs = new Map<string, number>();
  const meta = {
    branch: data.branch,
    track: data.track,
    semester: data.semester,
    url: data.url,
  };

  for (const course of data.courses) {
    const subjectSlug = resolveUniqueSubjectSlug(course, seenSlugs);
    await writeFileAtomic(
      join(subjectsDir, `${subjectSlug}.json`),
      `${JSON.stringify(course, null, 2)}\n`
    );
    await writeFileAtomic(
      join(subjectsDir, `${subjectSlug}.md`),
      formatSubjectMarkdown(course, meta)
    );
  }
}

/**
 * Writes a track-level `README.md` summarizing all semesters and linking to valid outputs.
 */
export async function writeTrackReadme(
  outputDir: string,
  branchName: string,
  branchSlug: string,
  trackName: string,
  trackSlug: string,
  semesters: SemesterStatusEntry[]
): Promise<void> {
  const lines: string[] = [
    `# ${branchName} — ${trackName}`,
    "",
    "| Semester | Status | Courses | Credits |",
    "| --- | --- | --- | --- |",
  ];

  for (const sem of semesters) {
    const semLabel =
      sem.status === "ok"
        ? `[${escapeTableCell(sem.semester)}](./${sem.semesterSlug}/syllabus.md)`
        : escapeTableCell(sem.semester);
    const credits = sem.totalCredits ?? "N/A";
    lines.push(
      `| ${semLabel} | ${sem.status} | ${sem.courseCount} | ${credits} |`
    );
  }

  const readmePath = join(outputDir, branchSlug, trackSlug, "README.md");
  await writeFileAtomic(readmePath, `${lines.join("\n")}\n`);
}

/**
 * Writes the root `index.json` manifest and `README.md` summary.
 */
export async function writeRootIndex(
  outputDir: string,
  manifest: IndexManifest
): Promise<void> {
  await writeFileAtomic(
    join(outputDir, "index.json"),
    `${JSON.stringify(manifest, null, 2)}\n`
  );

  const lines: string[] = [
    "# BEU Syllabus Archive",
    "",
    `- **Generated At:** ${manifest.generatedAt}`,
    `- **Source:** ${manifest.sourceUrl}`,
    "",
  ];

  for (const branch of manifest.branches) {
    lines.push(`## ${branch.branch} (\`${branch.branchSlug}\`)`, "");
    for (const track of branch.tracks) {
      lines.push(
        `### [${track.track}](./${branch.branchSlug}/${track.trackSlug}/README.md)`,
        "",
        "| Semester | Status | Courses | Credits |",
        "| --- | --- | --- | --- |"
      );
      for (const sem of track.semesters) {
        const semLabel =
          sem.status === "ok"
            ? `[${escapeTableCell(sem.semester)}](./${branch.branchSlug}/${track.trackSlug}/${sem.semesterSlug}/syllabus.md)`
            : escapeTableCell(sem.semester);
        const credits = sem.totalCredits ?? "N/A";
        lines.push(
          `| ${semLabel} | ${sem.status} | ${sem.courseCount} | ${credits} |`
        );
      }
      lines.push("");
    }
  }

  await writeFileAtomic(
    join(outputDir, "README.md"),
    `${lines.join("\n").trimEnd()}\n`
  );
}
