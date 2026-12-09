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
      assert.equal(webTech.units[0].hours, "6 Hours");
      assert.ok(webTech.units[0].topics.length >= 1);

      const elective = result.courses.find((c) => c.code === "ELECTIVE");
      assert.ok(elective);
      assert.equal(elective.category, "elective");
      assert.ok((elective.electiveOptions?.length ?? 0) >= 1);
      assert.equal(elective.electiveOptions?.[0].code, "OEC CS 701");
      assert.deepEqual(elective.electiveOptions?.[0].modules[0]?.topics, [
        "Swot Analysis",
        "Who Am I, Attributes",
      ]);

      const lab = result.courses.find((c) => c.code === "105501P");
      assert.ok(lab);
      assert.equal(lab.category, "lab");
    } finally {
      await browser.close();
    }
  });

  it("returns null when neither credits table nor course cards are present", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.setContent("<html><body><main><p>Coming soon</p></main></body></html>", {
        waitUntil: "domcontentloaded",
      });

      const result = await extractSemesterFromPage(page, {
        branch: "Computer Science & Eng.",
        branchSlug: "cse",
        track: "Core / Standard Curriculum",
        trackSlug: "core",
        semester: "8th Semester",
        semesterSlug: "8th-sem",
        url: "https://www.beuconnect.in/syllabus/cse/8th-sem",
      });

      assert.equal(result, null);
    } finally {
      await browser.close();
    }
  });
});
