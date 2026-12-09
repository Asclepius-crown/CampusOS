import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { discoverBranches, discoverTracksAndSemesters } from "../discover.ts";

const BASE_URL = "https://www.beuconnect.in";

describe("discover", () => {
  it("prioritizes cse at index 0 while preserving order of remaining branches", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.route(`${BASE_URL}/**`, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === "/syllabus") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<!doctype html>
              <html>
                <body>
                  <select aria-label="Academic Year">
                    <option value="2025">2025</option>
                  </select>
                  <select aria-label="Branch">
                    <option value="">Select Branch</option>
                    <option value="first-year">First Year (Common)</option>
                    <option value="ce">Civil Engineering</option>
                    <option value="CSE">Computer Science &amp; Eng.</option>
                    <option value="ece">Electronics &amp; Comm. Eng.</option>
                    <option value="me">Mechanical Engineering</option>
                  </select>
                </body>
              </html>`,
          });
          return;
        }
        await route.fulfill({ status: 404, body: "Not found" });
      });

      const branches = await discoverBranches(page, BASE_URL);
      assert.deepEqual(
        branches.map((b) => b.slug),
        ["cse", "first-year", "ce", "ece", "me"],
      );
      assert.deepEqual(branches[0], {
        slug: "cse",
        name: "Computer Science & Eng.",
        url: `${BASE_URL}/syllabus/cse`,
      });
      assert.deepEqual(branches[1], {
        slug: "first-year",
        name: "First Year (Common)",
        url: `${BASE_URL}/syllabus/first-year`,
      });
    } finally {
      await browser.close();
    }
  });

  it("discovers single-track core curriculum and semester links", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.route(`${BASE_URL}/**`, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === "/syllabus/me") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<!doctype html>
              <html>
                <body>
                  <nav><a href="/syllabus/cse/1st-sem">Other Branch Sem</a></nav>
                  <main>
                    <h1>Mechanical Engineering</h1>
                    <div class="quick-sem">
                      <a href="/syllabus/me/1st-sem">1st Semester</a>
                      <a href="/syllabus/me/2nd-sem">2nd Semester</a>
                      <a href="/syllabus/me/3rd-sem">3rd Semester</a>
                      <a href="/syllabus/me/4th-sem">4th Semester</a>
                      <a href="/syllabus/me/5th-sem">5th Semester</a>
                      <a href="/syllabus/me/6th-sem">6th Semester</a>
                      <a href="/syllabus/me/7th-sem">7th Semester</a>
                      <a href="/syllabus/me/8th-sem">8th Semester</a>
                    </div>
                  </main>
                </body>
              </html>`,
          });
          return;
        }
        await route.fulfill({ status: 404, body: "Not found" });
      });

      const tracks = await discoverTracksAndSemesters(
        page,
        {
          slug: "me",
          name: "Mechanical Engineering",
          url: `${BASE_URL}/syllabus/me`,
        },
        BASE_URL,
      );

      assert.equal(tracks.length, 1);
      assert.equal(tracks[0].slug, "core");
      assert.equal(tracks[0].name, "Core / Standard Curriculum");
      assert.equal(tracks[0].url, `${BASE_URL}/syllabus/me`);
      assert.equal(tracks[0].semesters.length, 8);
      assert.deepEqual(tracks[0].semesters[0], {
        slug: "1st-sem",
        name: "1st Semester",
        url: `${BASE_URL}/syllabus/me/1st-sem`,
      });
      assert.ok(tracks[0].semesters.every((s) => s.url.startsWith(BASE_URL)));
    } finally {
      await browser.close();
    }
  });

  it("discovers semesters from a semester select dropdown when no semester links exist", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.route(`${BASE_URL}/**`, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === "/syllabus/ece") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<!doctype html>
              <html>
                <body>
                  <main>
                    <select aria-label="Semester">
                      <option value="">Select Semester</option>
                      <option value="1st-sem">1st Semester</option>
                      <option value="2nd-sem">2nd Semester</option>
                    </select>
                  </main>
                </body>
              </html>`,
          });
          return;
        }
        await route.fulfill({ status: 404, body: "Not found" });
      });

      const tracks = await discoverTracksAndSemesters(
        page,
        {
          slug: "ece",
          name: "Electronics & Comm. Eng.",
          url: `${BASE_URL}/syllabus/ece`,
        },
        BASE_URL,
      );

      assert.equal(tracks.length, 1);
      assert.deepEqual(tracks[0].semesters, [
        {
          slug: "1st-sem",
          name: "1st Semester",
          url: `${BASE_URL}/syllabus/ece/1st-sem`,
        },
        {
          slug: "2nd-sem",
          name: "2nd Semester",
          url: `${BASE_URL}/syllabus/ece/2nd-sem`,
        },
      ]);
    } finally {
      await browser.close();
    }
  });

  it("discovers multi-track specializations and visits each track for semesters", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.route(`${BASE_URL}/**`, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === "/syllabus/cse") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<!doctype html>
              <html>
                <body>
                  <main>
                    <h1>Computer Science &amp; Engineering</h1>
                    <div class="tracks">
                      <a href="/syllabus/cse/core">Core / Standard Curriculum</a>
                      <a href="/syllabus/cse/ai-ml/1st-sem">1st Sem</a>
                      <a href="/syllabus/cse/ai-ml">AI &amp; ML</a>
                    </div>
                  </main>
                </body>
              </html>`,
          });
          return;
        }
        if (url.pathname === "/syllabus/cse/core") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<!doctype html>
              <html>
                <body>
                  <main>
                    <a href="/syllabus/cse/core/1st-sem">1st Sem</a>
                    <a href="/syllabus/cse/core/2nd-sem">2nd Sem</a>
                  </main>
                </body>
              </html>`,
          });
          return;
        }
        if (url.pathname === "/syllabus/cse/ai-ml") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<!doctype html>
              <html>
                <body>
                  <nav>
                    <a href="/syllabus/cse/core/1st-sem">Core 1st Sem</a>
                    <a href="/syllabus/cse/core/8th-sem">Core 8th Sem</a>
                  </nav>
                  <main>
                    <a href="/syllabus/cse/ai-ml/1st-sem">1st Semester</a>
                    <a href="/syllabus/cse/ai-ml/2nd-sem">2nd Semester</a>
                    <a href="/syllabus/cse/ai-ml/3rd-sem">3rd Semester</a>
                  </main>
                </body>
              </html>`,
          });
          return;
        }
        await route.fulfill({ status: 404, body: "Not found" });
      });

      const tracks = await discoverTracksAndSemesters(
        page,
        {
          slug: "cse",
          name: "Computer Science & Eng.",
          url: `${BASE_URL}/syllabus/cse`,
        },
        BASE_URL,
      );

      assert.equal(tracks.length, 2);
      assert.equal(tracks[0].slug, "core");
      assert.equal(tracks[0].name, "Core / Standard Curriculum");
      assert.deepEqual(tracks[0].semesters, [
        {
          slug: "1st-sem",
          name: "1st Sem",
          url: `${BASE_URL}/syllabus/cse/core/1st-sem`,
        },
        {
          slug: "2nd-sem",
          name: "2nd Sem",
          url: `${BASE_URL}/syllabus/cse/core/2nd-sem`,
        },
      ]);

      assert.equal(tracks[1].slug, "ai-ml");
      assert.equal(tracks[1].name, "AI & ML");
      assert.deepEqual(tracks[1].semesters, [
        {
          slug: "1st-sem",
          name: "1st Semester",
          url: `${BASE_URL}/syllabus/cse/ai-ml/1st-sem`,
        },
        {
          slug: "2nd-sem",
          name: "2nd Semester",
          url: `${BASE_URL}/syllabus/cse/ai-ml/2nd-sem`,
        },
        {
          slug: "3rd-sem",
          name: "3rd Semester",
          url: `${BASE_URL}/syllabus/cse/ai-ml/3rd-sem`,
        },
      ]);
    } finally {
      await browser.close();
    }
  });

  it("falls back to 1st-sem..2nd-sem for first-year when no semester links exist", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.route(`${BASE_URL}/**`, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === "/syllabus/first-year") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<!doctype html><html><body><main><h1>First Year</h1></main></body></html>`,
          });
          return;
        }
        await route.fulfill({ status: 404, body: "Not found" });
      });

      const tracks = await discoverTracksAndSemesters(
        page,
        {
          slug: "first-year",
          name: "First Year (Common)",
          url: `${BASE_URL}/syllabus/first-year`,
        },
        BASE_URL,
      );

      assert.equal(tracks.length, 1);
      assert.equal(tracks[0].slug, "core");
      assert.deepEqual(
        tracks[0].semesters.map((s) => s.slug),
        ["1st-sem", "2nd-sem"],
      );
      assert.ok(tracks[0].semesters.every((s) => s.url.startsWith(BASE_URL)));
    } finally {
      await browser.close();
    }
  });

  it("extracts clean semester name from multi-element semester card anchors", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.route(`${BASE_URL}/**`, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === "/syllabus/cse") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `<!doctype html>
              <html>
                <body>
                  <main>
                    <a href="/syllabus/cse/5th-sem">
                      <div>56 Theory • 4 Labs</div>
                      <h3>5th Semester</h3>
                      <p>Computer Science &amp; Engineering</p>
                      <span>View Courses &amp; Topics</span>
                    </a>
                    <a href="/syllabus/cse/6th-sem">
                      <span>12 Theory</span><span>6th Semester</span><span>View Syllabus</span>
                    </a>
                    <a href="/syllabus/cse/7th-sem">
                      <span>View Syllabus</span>
                    </a>
                  </main>
                </body>
              </html>`,
          });
          return;
        }
        await route.fulfill({ status: 404, body: "Not found" });
      });

      const tracks = await discoverTracksAndSemesters(
        page,
        {
          slug: "cse",
          name: "Computer Science & Eng.",
          url: `${BASE_URL}/syllabus/cse`,
        },
        BASE_URL,
      );

      assert.equal(tracks.length, 1);
      assert.deepEqual(tracks[0].semesters, [
        {
          slug: "5th-sem",
          name: "5th Semester",
          url: `${BASE_URL}/syllabus/cse/5th-sem`,
        },
        {
          slug: "6th-sem",
          name: "6th Semester",
          url: `${BASE_URL}/syllabus/cse/6th-sem`,
        },
        {
          slug: "7th-sem",
          name: "7th Semester",
          url: `${BASE_URL}/syllabus/cse/7th-sem`,
        },
      ]);
    } finally {
      await browser.close();
    }
  });

  it("discovers button-based curriculum and specialization tracks with query params", async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.route(`${BASE_URL}/**`, async (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === "/syllabus/cse") {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: `
              <html>
                <body>
                  <main>
                    <button type="button" onclick="setTrack('')">Core CurriculumCore / Standard Curriculum</button>
                    <button type="button" onclick="setTrack('Artificial Intelligence (AI)')">Specialization TrackArtificial Intelligence (AI)</button>
                    <a id="sem5" href="/syllabus/cse/5th-sem">5th Semester</a>
                  </main>
                  <script>
                    function setTrack(track) {
                      const link = document.getElementById('sem5');
                      link.setAttribute('href', track ? '/syllabus/cse/5th-sem?track=' + encodeURIComponent(track) : '/syllabus/cse/5th-sem');
                    }
                  </script>
                </body>
              </html>`,
          });
          return;
        }
        await route.fulfill({ status: 404, body: "Not found" });
      });

      const tracks = await discoverTracksAndSemesters(
        page,
        {
          slug: "cse",
          name: "Computer Science & Eng.",
          url: `${BASE_URL}/syllabus/cse`,
        },
        BASE_URL,
      );

      assert.equal(tracks.length, 2);
      assert.equal(tracks[0].slug, "core");
      assert.equal(tracks[0].semesters[0].url, `${BASE_URL}/syllabus/cse/5th-sem`);
      assert.equal(tracks[1].slug, "artificial-intelligence-ai");
      assert.equal(tracks[1].name, "Artificial Intelligence (AI)");
      assert.equal(
        tracks[1].semesters[0].url,
        `${BASE_URL}/syllabus/cse/5th-sem?track=Artificial%20Intelligence%20(AI)`,
      );
    } finally {
      await browser.close();
    }
  });
});
