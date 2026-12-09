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
