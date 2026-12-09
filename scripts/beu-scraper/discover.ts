import type { Page } from "playwright";
import type { BranchInfo, SemesterLink, TrackInfo } from "./types.ts";
import { slugify } from "./cli.ts";

const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"] as const;
const SEMESTER_SLUG_RE = /^\d+(?:st|nd|rd|th)-sem(?:ester)?$/i;

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function isSemesterSlug(segment: string): boolean {
  return SEMESTER_SLUG_RE.test(segment.trim());
}

function defaultSemestersForBranch(
  branchSlug: string,
  trackBaseUrl: string,
): SemesterLink[] {
  const count = branchSlug === "first-year" ? 2 : 8;
  return ORDINALS.slice(0, count).map((ord) => ({
    slug: `${ord}-sem`,
    name: `${ord} Semester`,
    url: `${trackBaseUrl}/${ord}-sem`,
  }));
}

/**
 * Navigates to `${baseUrl}/syllabus`, extracts all branches from the branch
 * `<select>` element, and orders `cse` at index 0 while preserving the
 * original order of all remaining branches.
 */
export async function discoverBranches(
  page: Page,
  baseUrl: string,
): Promise<BranchInfo[]> {
  const base = normalizeBaseUrl(baseUrl);
  await page.goto(`${base}/syllabus`, { waitUntil: "networkidle" });
  await page
    .waitForSelector("select option", { state: "attached", timeout: 10000 })
    .catch(() => {});

  const rawOptions = await page.evaluate(() => {
    const clean = (value: string | null | undefined): string =>
      (value ?? "").replace(/\s+/g, " ").trim();

    const selects = Array.from(document.querySelectorAll("select"));
    const branchSelect = selects.find((select) =>
      Array.from(select.querySelectorAll("option")).some((opt) => {
        const val = clean(opt.getAttribute("value") ?? opt.value).toLowerCase();
        return val === "cse" || val === "first-year";
      }),
    );

    if (!branchSelect) return [];

    return Array.from(branchSelect.querySelectorAll("option"))
      .map((opt) => ({
        rawSlug: clean(opt.getAttribute("value") ?? opt.value),
        name: clean(opt.textContent),
      }))
      .filter((opt) => opt.rawSlug.length > 0);
  });

  const seen = new Set<string>();
  const branches: BranchInfo[] = [];

  for (const opt of rawOptions) {
    const slug = (opt.rawSlug || slugify(opt.name)).toLowerCase();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    branches.push({
      slug,
      name: opt.name || slug,
      url: `${base}/syllabus/${slug}`,
    });
  }

  const cse = branches.filter((b) => b.slug === "cse");
  const rest = branches.filter((b) => b.slug !== "cse");
  return [...cse, ...rest];
}

async function collectSemestersFromPage(
  page: Page,
  branchSlug: string,
  trackBaseUrl: string,
  baseUrl: string,
): Promise<SemesterLink[]> {
  const raw = await page.evaluate(
    ({ trackBaseUrlInner, baseUrlInner }) => {
      const clean = (value: string | null | undefined): string =>
        (value ?? "").replace(/\s+/g, " ").trim();

      const semRe = /^\d+(?:st|nd|rd|th)-sem(?:ester)?$/i;
      const semTitleRe = /(?<!\d)(\d+(?:st|nd|rd|th)\s+Sem(?:ester)?)/i;
      const formatFallbackSemester = (slug: string): string => {
        const ordMatch = slug.match(/^(\d+(?:st|nd|rd|th))-sem(?:ester)?$/i);
        return ordMatch ? `${ordMatch[1].toLowerCase()} Semester` : slug;
      };
      const extractSemesterName = (el: Element, fallbackSlug: string): string => {
        const headingText = clean(el.querySelector("h1, h2, h3, h4")?.textContent);
        const headingMatch = headingText.match(semTitleRe);
        if (headingMatch) return headingMatch[1];

        const fullText = clean(el.textContent);
        const textMatch = fullText.match(semTitleRe);
        if (textMatch) return textMatch[1];

        return formatFallbackSemester(fallbackSlug);
      };
      const baseOrigin = new URL(baseUrlInner).origin;
      const trackPrefix = `${new URL(trackBaseUrlInner).pathname.replace(/\/+$/, "")}/`;

      const linkResults: Array<{ slug: string; name: string; url: string }> = [];
      const anchors = Array.from(document.querySelectorAll('a[href*="-sem"]'));
      for (const anchor of anchors) {
        const href = anchor.getAttribute("href");
        if (!href) continue;

        let resolved: URL;
        try {
          resolved = new URL(href, baseUrlInner);
        } catch {
          continue;
        }

        if (resolved.origin !== baseOrigin) continue;
        if (!resolved.pathname.startsWith(trackPrefix)) continue;

        const remainder = resolved.pathname.slice(trackPrefix.length).replace(/\/+$/, "");
        if (!remainder || remainder.includes("/")) continue;
        if (!semRe.test(remainder)) continue;

        const name = extractSemesterName(anchor, remainder);
        linkResults.push({
          slug: remainder.toLowerCase(),
          name,
          url: `${baseUrlInner}${resolved.pathname}${resolved.search}`,
        });
      }

      if (linkResults.length > 0) {
        return { kind: "links" as const, items: linkResults };
      }

      const selects = Array.from(document.querySelectorAll("select"));
      const semSelect = selects.find((select) =>
        Array.from(select.querySelectorAll("option")).some((opt) => {
          const val = clean(opt.getAttribute("value") ?? opt.value);
          return semRe.test(val);
        }),
      );

      if (semSelect) {
        const optionResults = Array.from(semSelect.querySelectorAll("option"))
          .map((opt) => ({
            slug: clean(opt.getAttribute("value") ?? opt.value).toLowerCase(),
            name: clean(opt.textContent),
          }))
          .filter((opt) => semRe.test(opt.slug));

        if (optionResults.length > 0) {
          return { kind: "options" as const, items: optionResults };
        }
      }

      const quickButtonRe = /^(\d+(?:st|nd|rd|th))\s+sem(?:ester)?$/i;
      const buttonResults: Array<{ slug: string; name: string }> = [];
      for (const btn of Array.from(document.querySelectorAll("button"))) {
        const text = clean(btn.textContent);
        const match = text.match(quickButtonRe);
        if (!match) continue;
        buttonResults.push({
          slug: `${match[1].toLowerCase()}-sem`,
          name: text,
        });
      }

      if (buttonResults.length > 0) {
        return { kind: "buttons" as const, items: buttonResults };
      }

      return { kind: "none" as const, items: [] };
    },
    { trackBaseUrlInner: trackBaseUrl, baseUrlInner: baseUrl },
  );

  const seen = new Set<string>();
  const semesters: SemesterLink[] = [];

  if (raw.kind === "links") {
    for (const item of raw.items) {
      if (seen.has(item.slug)) continue;
      seen.add(item.slug);
      semesters.push({
        slug: item.slug,
        name: item.name,
        url: item.url,
      });
    }
  } else if (raw.kind === "options" || raw.kind === "buttons") {
    for (const item of raw.items) {
      if (seen.has(item.slug)) continue;
      seen.add(item.slug);
      semesters.push({
        slug: item.slug,
        name: item.name || item.slug,
        url: `${trackBaseUrl}/${item.slug}`,
      });
    }
  }

  if (semesters.length === 0) {
    return defaultSemestersForBranch(branchSlug, trackBaseUrl);
  }

  return semesters;
}

/**
 * Navigates to `${baseUrl}/syllabus/${branch.slug}` to discover specialization
 * tracks (if any) and their semester links. Single-track branches emit a single
 * `"core"` track.
 */
export async function discoverTracksAndSemesters(
  page: Page,
  branch: BranchInfo,
  baseUrl: string,
): Promise<TrackInfo[]> {
  const base = normalizeBaseUrl(baseUrl);
  const branchUrl = `${base}/syllabus/${branch.slug}`;
  await page.goto(branchUrl, { waitUntil: "networkidle" });
  await page
    .waitForSelector('a[href*="/syllabus/"], select option', {
      state: "attached",
      timeout: 10000,
    })
    .catch(() => {});

  const rawTracks = await page.evaluate(
    ({ branchSlugInner, baseUrlInner }) => {
      const clean = (value: string | null | undefined): string =>
        (value ?? "").replace(/\s+/g, " ").trim();

      const baseOrigin = new URL(baseUrlInner).origin;
      const prefix = `/syllabus/${branchSlugInner}/`;
      const results: Array<{ segment: string; name: string; isDirect: boolean }> = [];

      const anchors = Array.from(document.querySelectorAll("a[href]"));
      for (const anchor of anchors) {
        const href = anchor.getAttribute("href");
        if (!href) continue;

        let resolved: URL;
        try {
          resolved = new URL(href, baseUrlInner);
        } catch {
          continue;
        }

        if (resolved.origin !== baseOrigin) continue;
        if (!resolved.pathname.startsWith(prefix)) continue;

        const remainder = resolved.pathname.slice(prefix.length).replace(/\/+$/, "");
        if (!remainder) continue;

        const segments = remainder.split("/").filter(Boolean);
        const firstSegment = segments[0] ?? "";
        if (!firstSegment) continue;

        const isDirect = segments.length === 1;
        const heading = anchor.querySelector("h1, h2, h3, h4, span");
        const name = isDirect
          ? clean(heading?.textContent) || clean(anchor.textContent) || firstSegment
          : firstSegment;
        results.push({ segment: firstSegment, name, isDirect });
      }

      return results;
    },
    { branchSlugInner: branch.slug, baseUrlInner: base },
  );

  const trackMap = new Map<
    string,
    { slug: string; name: string; url: string; isDirect: boolean }
  >();

  for (const item of rawTracks) {
    if (isSemesterSlug(item.segment)) continue;
    const slug = slugify(item.segment) || item.segment.toLowerCase();
    if (!slug) continue;

    const existing = trackMap.get(slug);
    if (!existing) {
      trackMap.set(slug, {
        slug,
        name: item.name || slug,
        url: `${base}/syllabus/${branch.slug}/${item.segment}`,
        isDirect: item.isDirect,
      });
    } else if (!existing.isDirect && item.isDirect) {
      existing.name = item.name || slug;
      existing.isDirect = true;
    }
  }

  const discoveredTracks = Array.from(trackMap.values());

  if (discoveredTracks.length > 0) {
    const tracks: TrackInfo[] = [];
    for (const track of discoveredTracks) {
      await page.goto(track.url, { waitUntil: "networkidle" });
      await page
        .waitForSelector('a[href*="-sem"], select option', {
          state: "attached",
          timeout: 10000,
        })
        .catch(() => {});
      const semesters = await collectSemestersFromPage(
        page,
        branch.slug,
        track.url,
        base,
      );
      tracks.push({
        slug: track.slug,
        name: track.name,
        url: track.url,
        semesters,
      });
    }
    return tracks;
  }

  // Check for button-based curriculum/specialization track switchers (e.g. Core Curriculum / Specialization Track)
  const buttonTracks = await page.evaluate(() => {
    const clean = (value: string | null | undefined): string =>
      (value ?? "").replace(/\s+/g, " ").trim();

    const buttons = Array.from(document.querySelectorAll("button"));
    const found: Array<{ index: number; isCore: boolean; name: string }> = [];

    buttons.forEach((btn, index) => {
      const text = clean(btn.textContent);
      if (/^Core Curriculum/i.test(text)) {
        const name = text.replace(/^Core Curriculum\s*/i, "").trim() || "Core / Standard Curriculum";
        found.push({ index, isCore: true, name });
      } else if (/^Specialization Track/i.test(text)) {
        const name = text.replace(/^Specialization Track\s*/i, "").trim();
        if (name) {
          found.push({ index, isCore: false, name });
        }
      }
    });

    return found;
  });

  if (buttonTracks.length > 0) {
    const tracks: TrackInfo[] = [];
    const seenSlugs = new Set<string>();

    for (const bt of buttonTracks) {
      const slug = bt.isCore ? "core" : slugify(bt.name);
      if (!slug || seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);

      await page.locator("button").nth(bt.index).click();
      await page.waitForTimeout(150);

      const semesters = await collectSemestersFromPage(
        page,
        branch.slug,
        branchUrl,
        base,
      );

      const trackUrl =
        bt.isCore
          ? branchUrl
          : `${branchUrl}?track=${encodeURIComponent(bt.name)}`;

      tracks.push({
        slug,
        name: bt.name,
        url: trackUrl,
        semesters,
      });
    }

    return tracks;
  }

  const semesters = await collectSemestersFromPage(
    page,
    branch.slug,
    branchUrl,
    base,
  );
  return [
    {
      slug: "core",
      name: "Core / Standard Curriculum",
      url: branch.url || branchUrl,
      semesters,
    },
  ];
}
