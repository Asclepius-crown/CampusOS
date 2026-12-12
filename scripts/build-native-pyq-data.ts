/**
 * Builds the compact BEU PYQ dataset bundled by the native app.
 *
 * Reads the scraped archive in `BEU_PYQ/` and the syllabus dataset in
 * `apps/native/data/beu-syllabus.json`, parses paper HTML into structured
 * questions/instructions/headers while retaining minified HTML fallback,
 * links syllabus courses to matching PYQ subjects, and writes
 * `apps/native/data/beu-pyq.json`.
 *
 * Usage: node scripts/build-native-pyq-data.ts
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { parsePaperHtml, type ParsedPaper } from "./beu-pyq/parse-html.ts";
import type { ArchivedPyqIndex, ArchivedPyqSubject } from "./scrape-beu-pyq.ts";

const PYQ_ARCHIVE_DIR = resolve(process.cwd(), "BEU_PYQ");
const SYLLABUS_DATA_PATH = resolve(process.cwd(), "apps/native/data/beu-syllabus.json");
const OUT_PATH = resolve(process.cwd(), "apps/native/data/beu-pyq.json");

export type PyqExamType = "Regular" | "Backlog" | "Special" | "Old Course";

export type NativePyqPaper = {
  id: string;
  examTitle: string;
  year: number | null;
  examType: PyqExamType;
  paperCode: string | null;
  fullMarks: string | null;
  time: string | null;
  structured: ParsedPaper;
  html: string;
};

export type NativePyqSubject = {
  id: string;
  code: string;
  paperCodes: string[];
  name: string;
  semesterGroup: string;
  syllabusCourseIds: string[];
  papers: NativePyqPaper[];
};

export type NativePyqDataset = {
  generatedAt: string;
  source: string;
  subjectCount: number;
  paperCount: number;
  subjects: NativePyqSubject[];
  courseToPyqIds: Record<string, string[]>;
};

type SyllabusDataset = {
  courses: Record<
    string,
    {
      code: string;
      title: string;
    }
  >;
};

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCode(code: string): string {
  return code.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function inferExamType(examTitle: string): PyqExamType {
  if (/backlog/i.test(examTitle)) return "Backlog";
  if (/special/i.test(examTitle)) return "Special";
  if (/\bold\b/i.test(examTitle)) return "Old Course";
  return "Regular";
}

function extractYear(examTitle: string): number | null {
  const match = /\b(20\d{2})\b/.exec(examTitle);
  return match ? Number.parseInt(match[1], 10) : null;
}

function minifyHtml(html: string): string {
  return html
    .replace(/\r\n/g, "\n")
    .replace(/>\s+</g, "><")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

async function main(): Promise<void> {
  const indexRaw = await readFile(join(PYQ_ARCHIVE_DIR, "index.json"), "utf8");
  const index = JSON.parse(indexRaw) as ArchivedPyqIndex;

  let syllabusCourses: Array<{ id: string; code: string; title: string }> = [];
  try {
    const sylRaw = await readFile(SYLLABUS_DATA_PATH, "utf8");
    const syl = JSON.parse(sylRaw) as SyllabusDataset;
    syllabusCourses = Object.entries(syl.courses).map(([id, course]) => ({
      id,
      code: course.code,
      title: course.title,
    }));
  } catch {
    console.warn("Warning: beu-syllabus.json not found; skipping syllabus course linking.");
  }

  // Build lookup indexes for syllabus courses
  const sylByCode = new Map<string, string[]>();
  const sylByTitle = new Map<string, string[]>();

  for (const course of syllabusCourses) {
    const nc = normalizeCode(course.code);
    if (nc && !nc.includes("x")) {
      const list = sylByCode.get(nc) ?? [];
      list.push(course.id);
      sylByCode.set(nc, list);
    }
    const nt = normalizeTitle(course.title);
    if (nt) {
      const list = sylByTitle.get(nt) ?? [];
      list.push(course.id);
      sylByTitle.set(nt, list);
    }
  }

  const subjects: NativePyqSubject[] = [];
  const courseToPyqSet = new Map<string, Set<string>>();
  let totalPapers = 0;
  let parsedWithQuestions = 0;

  for (const entry of index.subjects) {
    const subjectRaw = await readFile(
      join(PYQ_ARCHIVE_DIR, "subjects", `${entry.id}.json`),
      "utf8",
    );
    const archived = JSON.parse(subjectRaw) as ArchivedPyqSubject;

    const paperCodeSet = new Set<string>();
    const normSubCode = normalizeCode(archived.code);
    if (/^\d{5,6}$/.test(normSubCode)) {
      paperCodeSet.add(archived.code.trim());
    }

    const papers: NativePyqPaper[] = archived.papers.map((rawPaper, idx) => {
      const structured = parsePaperHtml(rawPaper.html);
      if (structured.questions.length > 0) {
        parsedWithQuestions += 1;
      }

      const rawTitle = rawPaper.examTitle?.trim() || structured.header.examTitle || "Examination Paper";
      const paperCode = structured.header.code ?? null;
      if (paperCode) {
        for (const part of paperCode.split(/[/,]/)) {
          const trimmed = part.trim();
          if (trimmed) paperCodeSet.add(trimmed);
        }
      }

      return {
        id: `${archived.id}--p${idx + 1}`,
        examTitle: rawTitle,
        year: extractYear(rawTitle),
        examType: inferExamType(rawTitle),
        paperCode,
        fullMarks: structured.header.fullMarks ?? null,
        time: structured.header.time ?? null,
        structured,
        html: minifyHtml(rawPaper.html),
      };
    });

    // Sort papers newest year first
    papers.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    totalPapers += papers.length;

    // Link syllabus courses
    const matchedCourseIds = new Set<string>();
    const codesToCheck = [archived.code, ...paperCodeSet];
    for (const c of codesToCheck) {
      const nc = normalizeCode(c);
      for (const cid of sylByCode.get(nc) ?? []) {
        matchedCourseIds.add(cid);
      }
    }
    const nt = normalizeTitle(archived.name);
    for (const cid of sylByTitle.get(nt) ?? []) {
      matchedCourseIds.add(cid);
    }

    for (const cid of matchedCourseIds) {
      const set = courseToPyqSet.get(cid) ?? new Set<string>();
      set.add(archived.id);
      courseToPyqSet.set(cid, set);
    }

    subjects.push({
      id: archived.id,
      code: archived.code,
      paperCodes: [...paperCodeSet],
      name: archived.name,
      semesterGroup: archived.semesterGroup,
      syllabusCourseIds: [...matchedCourseIds],
      papers,
    });
  }

  const courseToPyqIds: Record<string, string[]> = {};
  for (const [cid, set] of courseToPyqSet.entries()) {
    courseToPyqIds[cid] = [...set];
  }

  const dataset: NativePyqDataset = {
    generatedAt: new Date().toISOString(),
    source: index.sourceUrl,
    subjectCount: subjects.length,
    paperCount: totalPapers,
    subjects,
    courseToPyqIds,
  };

  await mkdir(dirname(OUT_PATH), { recursive: true });
  await writeFile(OUT_PATH, JSON.stringify(dataset), "utf8");

  console.log(
    `Built ${OUT_PATH}: ${subjects.length} subjects, ${totalPapers} papers (${parsedWithQuestions} with structured questions), ${Object.keys(courseToPyqIds).length} syllabus courses linked.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
