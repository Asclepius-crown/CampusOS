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
