import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type {
  Course,
  IndexManifest,
  SemesterStatusEntry,
  SemesterSyllabus,
} from "../types.ts";
import {
  formatSemesterMarkdown,
  formatSubjectMarkdown,
  hasValidSemesterOutput,
  writeRootIndex,
  writeSemesterOutput,
  writeTrackReadme,
} from "../serialize.ts";

function makeSampleSyllabus(): SemesterSyllabus {
  return {
    branch: "Computer Science & Engineering",
    branchSlug: "cse",
    track: "Core",
    trackSlug: "core",
    semester: "5th Sem",
    semesterSlug: "5th-sem",
    url: "https://example.edu/beu/cse/core/5th-sem",
    scrapedAt: "2026-12-09T09:00:00.000Z",
    creditsTable: [
      {
        title: "Web Technology",
        code: "105501",
        l: "3",
        t: "0",
        p: "0",
        credits: "3",
      },
      {
        title: "Program Elective - I",
        code: "105506",
        l: "3",
        t: "0",
        p: "0",
        credits: "3",
      },
    ],
    totalCredits: 22,
    courses: [
      {
        title: "Web Technology",
        code: "105501",
        category: "theory",
        unitCount: 2,
        units: [
          {
            title: "Module 1: HTML & CSS",
            hours: "8 hrs",
            topics: ["Semantic HTML5", "Flexbox and Grid"],
          },
          {
            title: "Module 2: JavaScript",
            hours: null,
            topics: ["DOM manipulation", "Async/Await"],
          },
        ],
      },
      {
        title: "Program Elective - I",
        code: "105506",
        category: "elective",
        unitCount: 1,
        units: [],
        electiveOptions: [
          {
            title: "Cloud Computing",
            code: "105506A",
            modules: [
              {
                title: "Module 1: Virtualization",
                hours: "6 hrs",
                topics: ["Hypervisors", "Containers"],
              },
            ],
          },
        ],
      },
    ],
  };
}

describe("serialize", () => {
  const createdDirs: string[] = [];

  async function makeTempDir(): Promise<string> {
    const dir = await mkdtemp(join(tmpdir(), "beu-serialize-test-"));
    createdDirs.push(dir);
    return dir;
  }

  after(async () => {
    await Promise.all(
      createdDirs.map((dir) => rm(dir, { recursive: true, force: true }))
    );
  });

  it("formatSemesterMarkdown includes heading, track, L-T-P table, and unit/elective bullets", () => {
    const data = makeSampleSyllabus();
    const md = formatSemesterMarkdown(data);

    assert.ok(md.includes("# Computer Science & Engineering — 5th Sem"));
    assert.ok(md.includes("Core"));
    assert.ok(md.includes("| Course Title | Code | L | T | P | Credits |"));
    assert.ok(md.includes("| Web Technology | 105501 | 3 | 0 | 0 | 3 |"));
    assert.ok(md.includes("- Semantic HTML5"));
    assert.ok(md.includes("- Flexbox and Grid"));
    assert.ok(md.includes("Cloud Computing"));
    assert.ok(md.includes("- Hypervisors"));
  });

  it("formatSubjectMarkdown renders course metadata, units, and elective options", () => {
    const data = makeSampleSyllabus();
    const theoryMd = formatSubjectMarkdown(data.courses[0], {
      branch: data.branch,
      track: data.track,
      semester: data.semester,
      url: data.url,
    });
    assert.ok(theoryMd.includes("# Web Technology (105501)"));
    assert.ok(theoryMd.includes("Computer Science & Engineering"));
    assert.ok(theoryMd.includes("- Semantic HTML5"));

    const electiveMd = formatSubjectMarkdown(data.courses[1], {
      branch: data.branch,
      track: data.track,
      semester: data.semester,
      url: data.url,
    });
    assert.ok(electiveMd.includes("Cloud Computing"));
    assert.ok(electiveMd.includes("- Containers"));
  });

  it("writeSemesterOutput writes json, md, and deduplicated subject files, and hasValidSemesterOutput validates them", async () => {
    const tmpDir = await makeTempDir();
    const data = makeSampleSyllabus();

    const duplicateLabA: Course = {
      title: "Seminar",
      code: "",
      category: "lab",
      unitCount: 1,
      units: [{ title: "Module 1", hours: null, topics: ["Presentation"] }],
    };
    const duplicateLabB: Course = {
      title: "Seminar",
      code: "   ",
      category: "lab",
      unitCount: 1,
      units: [{ title: "Module 1", hours: null, topics: ["Report"] }],
    };
    data.courses.push(duplicateLabA, duplicateLabB);

    await writeSemesterOutput(tmpDir, data);

    const semDir = join(tmpDir, "cse", "core", "5th-sem");
    const jsonRaw = await readFile(join(semDir, "syllabus.json"), "utf8");
    const parsed = JSON.parse(jsonRaw) as SemesterSyllabus;
    assert.equal(parsed.branchSlug, "cse");
    assert.equal(parsed.courses.length, 4);

    const mdRaw = await readFile(join(semDir, "syllabus.md"), "utf8");
    assert.ok(mdRaw.includes("# Computer Science & Engineering — 5th Sem"));

    const webJson = JSON.parse(
      await readFile(
        join(semDir, "subjects", "105501-web-technology.json"),
        "utf8"
      )
    ) as Course;
    assert.equal(webJson.code, "105501");

    const webMd = await readFile(
      join(semDir, "subjects", "105501-web-technology.md"),
      "utf8"
    );
    assert.ok(webMd.includes("# Web Technology (105501)"));

    const firstEmpty = JSON.parse(
      await readFile(join(semDir, "subjects", "subject-seminar.json"), "utf8")
    ) as Course;
    assert.equal(firstEmpty.units[0].topics[0], "Presentation");

    const secondEmpty = JSON.parse(
      await readFile(
        join(semDir, "subjects", "subject-seminar-2.json"),
        "utf8"
      )
    ) as Course;
    assert.equal(secondEmpty.units[0].topics[0], "Report");

    assert.equal(
      await hasValidSemesterOutput(tmpDir, "cse", "core", "5th-sem"),
      true
    );
    assert.equal(
      await hasValidSemesterOutput(tmpDir, "cse", "core", "6th-sem"),
      false
    );

    const corruptDir = join(tmpDir, "cse", "core", "corrupt-sem");
    await mkdir(corruptDir, { recursive: true });
    await writeFile(join(corruptDir, "syllabus.json"), "{not-valid-json", "utf8");
    assert.equal(
      await hasValidSemesterOutput(tmpDir, "cse", "core", "corrupt-sem"),
      false
    );
  });

  it("writeTrackReadme creates track README.md with links to semesters", async () => {
    const tmpDir = await makeTempDir();
    const semesters: SemesterStatusEntry[] = [
      {
        semester: "5th Sem",
        semesterSlug: "5th-sem",
        url: "https://example.edu/5th-sem",
        status: "ok",
        courseCount: 6,
        totalCredits: 22,
      },
      {
        semester: "6th Sem",
        semesterSlug: "6th-sem",
        url: "https://example.edu/6th-sem",
        status: "unavailable",
        courseCount: 0,
        totalCredits: null,
      },
    ];

    await writeTrackReadme(
      tmpDir,
      "Computer Science & Engineering",
      "cse",
      "Core",
      "core",
      semesters
    );

    const readme = await readFile(
      join(tmpDir, "cse", "core", "README.md"),
      "utf8"
    );
    assert.ok(readme.includes("Computer Science & Engineering"));
    assert.ok(readme.includes("Core"));
    assert.ok(readme.includes("[5th Sem](./5th-sem/syllabus.md)"));
    assert.ok(readme.includes("unavailable"));
  });

  it("writeRootIndex creates index.json and README.md summarizing branches, tracks, and statuses", async () => {
    const tmpDir = await makeTempDir();
    const manifest: IndexManifest = {
      generatedAt: "2026-12-09T09:15:00.000Z",
      sourceUrl: "https://example.edu/beu",
      branches: [
        {
          branch: "Computer Science & Engineering",
          branchSlug: "cse",
          tracks: [
            {
              track: "Core",
              trackSlug: "core",
              semesters: [
                {
                  semester: "5th Sem",
                  semesterSlug: "5th-sem",
                  url: "https://example.edu/5th-sem",
                  status: "ok",
                  courseCount: 6,
                  totalCredits: 22,
                },
              ],
            },
          ],
        },
      ],
    };

    await writeRootIndex(tmpDir, manifest);

    const indexJson = JSON.parse(
      await readFile(join(tmpDir, "index.json"), "utf8")
    ) as IndexManifest;
    assert.equal(indexJson.branches.length, 1);
    assert.equal(indexJson.branches[0].branchSlug, "cse");

    const rootReadme = await readFile(join(tmpDir, "README.md"), "utf8");
    assert.ok(rootReadme.includes("Computer Science & Engineering"));
    assert.ok(rootReadme.includes("Core"));
    assert.ok(rootReadme.includes("./cse/core/README.md"));
    assert.ok(rootReadme.includes("5th Sem"));
    assert.ok(rootReadme.includes("ok"));
  });

  it("does not duplicate (X Hours) suffix when unit title already contains hours", () => {
    const data = makeSampleSyllabus();
    data.courses = [
      {
        title: "Operating Systems",
        code: "105502",
        category: "theory",
        unitCount: 1,
        units: [
          {
            title: "Unit 1: Process Management (6 Hours)",
            hours: "6 Hours",
            topics: ["Processes", "Threads"],
          },
        ],
      },
    ];

    const semMd = formatSemesterMarkdown(data);
    assert.ok(semMd.includes("#### Unit 1: Process Management (6 Hours)\n"));
    assert.ok(!semMd.includes("(6 Hours) (6 Hours)"));

    const subMd = formatSubjectMarkdown(data.courses[0], {
      branch: data.branch,
      track: data.track,
      semester: data.semester,
      url: data.url,
    });
    assert.ok(subMd.includes("## Unit 1: Process Management (6 Hours)\n"));
    assert.ok(!subMd.includes("(6 Hours) (6 Hours)"));
  });
});
