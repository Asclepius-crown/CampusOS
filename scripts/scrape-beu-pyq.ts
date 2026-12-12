/**
 * Fetches the BEU Connect structured PYQ dataset and writes a clean per-subject
 * archive under `BEU_PYQ/` (matching the `BEU_Syllabus/` convention).
 *
 * Usage:
 *   node scripts/scrape-beu-pyq.ts
 *   node scripts/scrape-beu-pyq.ts --input /tmp/pyq.json
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const SOURCE_URL =
  "https://raw.githubusercontent.com/Beuconnect/beu-connect-content/main/BEUConnect_PYQ_structured.json";
const DEFAULT_OUT_DIR = resolve(process.cwd(), "BEU_PYQ");
const RETRY_DELAYS_MS = [1000, 2000, 4000] as const;

type RawPaper = {
  examTitle: string | null;
  html: string;
};

type RawSubject = {
  code: string;
  name: string;
  semesterGroup: string;
  papers: RawPaper[];
};

type RawDataset = {
  testVersion?: string;
  qp1?: RawSubject[];
  qp2?: RawSubject[];
  qp3?: RawSubject[];
  qp4?: RawSubject[];
};

export type ArchivedPyqSubject = {
  id: string;
  code: string;
  name: string;
  semesterGroup: string;
  bucket: "qp1" | "qp2" | "qp3" | "qp4";
  papers: RawPaper[];
};

export type ArchivedPyqIndex = {
  generatedAt: string;
  sourceUrl: string;
  testVersion: string | null;
  subjectCount: number;
  paperCount: number;
  subjects: Array<{
    id: string;
    code: string;
    name: string;
    semesterGroup: string;
    bucket: "qp1" | "qp2" | "qp3" | "qp4";
    paperCount: number;
  }>;
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeSemesterGroup(group: string): string {
  return group.replace(/^5rd-6th$/i, "5th-6th").trim();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

async function fetchWithRetry(url: string): Promise<string> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return await res.text();
    } catch (error) {
      lastError = error;
      if (attempt < RETRY_DELAYS_MS.length) {
        await sleep(RETRY_DELAYS_MS[attempt]);
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

function parseArgs(argv: string[]): { inputPath?: string; outDir: string } {
  let inputPath: string | undefined;
  let outDir = DEFAULT_OUT_DIR;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--input" && argv[i + 1]) {
      inputPath = resolve(argv[i + 1]);
      i += 1;
    } else if (argv[i] === "--out" && argv[i + 1]) {
      outDir = resolve(argv[i + 1]);
      i += 1;
    }
  }
  return { inputPath, outDir };
}

async function main(): Promise<void> {
  const { inputPath, outDir } = parseArgs(process.argv.slice(2));
  const rawText = inputPath
    ? await readFile(inputPath, "utf8")
    : await fetchWithRetry(SOURCE_URL);

  const raw = JSON.parse(rawText) as RawDataset;
  const buckets = ["qp1", "qp2", "qp3", "qp4"] as const;

  const subjectsDir = join(outDir, "subjects");
  await mkdir(subjectsDir, { recursive: true });

  const usedIds = new Set<string>();
  const indexSubjects: ArchivedPyqIndex["subjects"] = [];
  let totalPapers = 0;

  for (const bucket of buckets) {
    const entries = raw[bucket] ?? [];
    for (const entry of entries) {
      const baseSlug = `${slugify(entry.code)}--${slugify(entry.name)}`;
      let id = baseSlug;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      usedIds.add(id);

      const normalized: ArchivedPyqSubject = {
        id,
        code: entry.code.trim(),
        name: entry.name.trim(),
        semesterGroup: normalizeSemesterGroup(entry.semesterGroup),
        bucket,
        papers: Array.isArray(entry.papers) ? entry.papers : [],
      };

      totalPapers += normalized.papers.length;
      await writeFile(
        join(subjectsDir, `${id}.json`),
        `${JSON.stringify(normalized, null, 2)}\n`,
        "utf8",
      );

      indexSubjects.push({
        id: normalized.id,
        code: normalized.code,
        name: normalized.name,
        semesterGroup: normalized.semesterGroup,
        bucket: normalized.bucket,
        paperCount: normalized.papers.length,
      });
    }
  }

  const index: ArchivedPyqIndex = {
    generatedAt: new Date().toISOString(),
    sourceUrl: SOURCE_URL,
    testVersion: raw.testVersion ?? null,
    subjectCount: indexSubjects.length,
    paperCount: totalPapers,
    subjects: indexSubjects,
  };

  await writeFile(
    join(outDir, "index.json"),
    `${JSON.stringify(index, null, 2)}\n`,
    "utf8",
  );

  console.log(
    `Archived ${index.subjectCount} subjects (${index.paperCount} papers) to ${outDir}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
