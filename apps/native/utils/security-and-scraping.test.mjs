import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isValidEmail, isValidRollNo, normalizeRollNo } from "./auth-validation.ts";
import { normalizeBeuCode, normalizeBeuTitle } from "./beu-normalize.ts";
import {
  BeuCourseExamsArraySchema,
  BeuStudentResultSchema,
  buildTurnstileHtml,
  TurnstileBridgeMessageSchema,
} from "./beu-result-validation.ts";
import {
  extractPdfUrlFromHtml,
  parseCollegeNotices,
  parseUniversityNoticeRows,
  PdfViewerBridgeMessageSchema,
} from "./notices-scraper.ts";
import { fetchWithTimeout, normalizeSafeHttpUrl, sanitizeStaticHtml } from "./safe-url.ts";

describe("auth-validation", () => {
  it("validates emails and normalizes roll numbers", () => {
    assert.equal(isValidEmail("student@college.edu"), true);
    assert.equal(isValidEmail("bad-email"), false);
    assert.equal(normalizeRollNo("  23cs10 "), "23CS10");
    assert.equal(isValidRollNo("23cs10"), true);
    assert.equal(isValidRollNo("CS10"), false);
  });
});

describe("safe-url and HTML sanitization", () => {
  it("allows only http/https URLs and enforces optional host allowlist", () => {
    assert.equal(
      normalizeSafeHttpUrl(
        "/uploads/circular.pdf",
        "https://www.gecbuxar.ac.in/category/notices/",
        ["gecbuxar.ac.in"],
      ),
      "https://www.gecbuxar.ac.in/uploads/circular.pdf",
    );
    assert.equal(normalizeSafeHttpUrl("javascript:alert(1)"), null);
    assert.equal(normalizeSafeHttpUrl("file:///etc/passwd"), null);
    assert.equal(normalizeSafeHttpUrl("intent://scan/#Intent;end"), null);
    assert.equal(
      normalizeSafeHttpUrl("https://evil.example/notice.pdf", undefined, ["beu-bih.ac.in"]),
      null,
    );
  });

  it("strips executable HTML while preserving safe markup and data images", () => {
    const dirty =
      '<div onclick="alert(1)"><script>steal()</script><iframe src="https://evil.test"></iframe><a href="javascript:evil()">Link</a><img src="data:image/png;base64,AAA" onerror="boom()"><table><tr><td>Q1</td></tr></table></div>';
    const clean = sanitizeStaticHtml(dirty);
    assert.equal(clean.includes("<script"), false);
    assert.equal(clean.includes("<iframe"), false);
    assert.equal(clean.includes("onclick="), false);
    assert.equal(clean.includes("onerror="), false);
    assert.equal(clean.includes("javascript:"), false);
    assert.equal(clean.includes("data:image/png;base64,AAA"), true);
    assert.equal(clean.includes("<table><tr><td>Q1</td></tr></table>"), true);
  });

  it("rejects hung fetch requests on timeout", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (_url, init) =>
      new Promise((_, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      });

    try {
      await assert.rejects(
        fetchWithTimeout("https://beu-bih.ac.in/test", { timeoutMs: 25 }),
        /Request timed out/,
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe("notices-scraper", () => {
  it("skips malformed hrefs in college HTML without crashing the board", () => {
    const html = `
      <div>
        <a href="http://[broken-url">Broken College Circular Title Here</a>
        <a href="https://evil.example/2026/01/phish/">Off-host Notice Title Here</a>
        <a href="/2026/05/end-sem-schedule/">End Semester Examination Schedule 2026</a>
        <span>12 May 2026</span>
      </div>
    `;
    const items = parseCollegeNotices(html);
    assert.equal(items.length, 1);
    assert.equal(items[0]?.url, "https://www.gecbuxar.ac.in/2026/05/end-sem-schedule/");
    assert.equal(items[0]?.date, "12 May 2026");
  });

  it("validates university WebView bridge payloads and filters unsafe URLs", () => {
    const badJson = parseUniversityNoticeRows("{not json");
    assert.equal(badJson.ok, false);

    const payload = JSON.stringify({
      type: "notices",
      rows: [
        { date: "10 May 2026", title: "Unsafe link", url: "javascript:alert(1)" },
        { date: "11 May 2026", title: "  Valid BEU Notice  ", url: "/circulars/exam.pdf" },
      ],
    });
    const parsed = parseUniversityNoticeRows(payload);
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.items.length, 1);
      assert.equal(parsed.items[0]?.url, "https://beu-bih.ac.in/circulars/exam.pdf");
      assert.equal(parsed.items[0]?.title, "Valid BEU Notice");
    }
  });

  it("extracts only http/https PDF URLs from HTML", () => {
    const html = `<a href="javascript:alert(1).pdf">bad</a><a href="/docs/notice-1.pdf?v=2">good</a>`;
    assert.equal(
      extractPdfUrlFromHtml(html, "https://www.gecbuxar.ac.in/2026/05/notice/"),
      "https://www.gecbuxar.ac.in/docs/notice-1.pdf?v=2",
    );
  });

  it("validates PDF viewer bridge messages", () => {
    assert.equal(PdfViewerBridgeMessageSchema.safeParse({ type: "ready" }).success, true);
    assert.equal(
      PdfViewerBridgeMessageSchema.safeParse({ type: "error", message: "boom" }).success,
      true,
    );
    assert.equal(PdfViewerBridgeMessageSchema.safeParse({ type: "unknown" }).success, false);
  });
});

describe("beu-result-validation", () => {
  it("validates exam list and student result schemas while rejecting malformed HTML/objects", () => {
    assert.equal(BeuCourseExamsArraySchema.safeParse({ html: "error" }).success, false);
    assert.equal(
      BeuStudentResultSchema.safeParse({
        redg_no: "23105110001",
        name: "Student Name",
        theorySubjects: [{ code: "105601", name: "Compiler Design", grade: "A" }],
      }).success,
      true,
    );
    assert.equal(BeuStudentResultSchema.safeParse({ name: "" }).success, false);
  });

  it("rejects unsafe Turnstile sitekeys and validates bridge messages", () => {
    assert.throws(() => buildTurnstileHtml('bad";alert(1);//'));
    assert.equal(
      buildTurnstileHtml("0x4AAAAAADn09PiriH4xxgIz").includes("Content-Security-Policy"),
      true,
    );
    assert.equal(
      TurnstileBridgeMessageSchema.safeParse({ type: "token", token: "abc" }).success,
      true,
    );
    assert.equal(TurnstileBridgeMessageSchema.safeParse({ type: "token" }).success, false);
  });
});

describe("beu-normalize", () => {
  it("normalizes BEU course codes and titles consistently", () => {
    assert.equal(normalizeBeuCode("CS-105 601"), "cs105601");
    assert.equal(
      normalizeBeuTitle("Data Structures & Algorithms (CS-301)!"),
      "data structures and algorithms cs 301",
    );
  });
});
