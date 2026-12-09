import type { Page } from "playwright";
import type {
  Course,
  CreditRow,
  ElectiveOption,
  SemesterSyllabus,
  UnitModule,
} from "./types.ts";

export interface SemesterMeta {
  branch: string;
  branchSlug: string;
  track: string;
  trackSlug: string;
  semester: string;
  semesterSlug: string;
  url: string;
}

/**
 * Extracts structured syllabus data (credits table, theory/lab units, and
 * elective options) from a rendered BEU syllabus page. Returns `null` when
 * neither credits rows nor course cards are present.
 */
export async function extractSemesterFromPage(
  page: Page,
  meta: SemesterMeta,
): Promise<SemesterSyllabus | null> {
  const extracted = await page.evaluate(() => {
    const clean = (value: string | null | undefined): string =>
      (value ?? "").replace(/\s+/g, " ").trim();

    const extractHeadingText = (heading: Element | null): string => {
      if (!heading) return "";
      const spans = heading.querySelectorAll("span");
      if (spans.length > 1) {
        const last = clean(spans[spans.length - 1]?.textContent);
        if (last) return last;
      }
      return clean(heading.textContent);
    };

    const parseHours = (title: string): string | null => {
      const match = title.match(/\((\d+(?:\.\d+)?\s*(?:hours?|hrs?))\)/i);
      return match ? clean(match[1]) : null;
    };

    const creditsTable: CreditRow[] = [];
    let totalCredits: number | null = null;

    const tableRows = Array.from(document.querySelectorAll("table tbody tr"));
    for (const row of tableRows) {
      const cells = Array.from(row.querySelectorAll("td")).map((td) =>
        clean(td.textContent),
      );
      if (cells.length < 6) continue;

      const [title, code, l, t, p, credits] = cells;
      if (title.toUpperCase() === "TOTAL") {
        const parsed = Number.parseFloat(credits);
        if (!Number.isNaN(parsed)) {
          totalCredits = parsed;
        }
        continue;
      }

      creditsTable.push({ title, code, l, t, p, credits });
    }

    const courses: Course[] = [];
    const courseCards = Array.from(document.querySelectorAll(".space-y-6 > div"));

    for (const card of courseCards) {
      const title = clean(card.querySelector("h3")?.textContent);
      if (!title) continue;

      const code = clean(card.querySelector("span.font-mono")?.textContent);
      const subtitle = clean(
        card.querySelector("span.text-muted-foreground")?.textContent,
      );
      const cardText = clean(card.textContent);

      let category: Course["category"] = "theory";
      if (/laboratory/i.test(subtitle)) {
        category = "lab";
      } else if (/available elective tracks/i.test(cardText)) {
        category = "elective";
      }

      if (category === "elective") {
        const optionCards = Array.from(card.querySelectorAll("div.p-4"));
        const electiveOptions: ElectiveOption[] = [];

        for (const optCard of optionCards) {
          const optTitle = extractHeadingText(optCard.querySelector("h4"));
          const optCode = clean(optCard.querySelector("span.font-mono")?.textContent);
          const moduleBlocks = Array.from(optCard.querySelectorAll("div.pl-3"));
          const modules: UnitModule[] = [];

          for (const modBlock of moduleBlocks) {
            const modTitle = clean(modBlock.querySelector("p.font-medium")?.textContent);
            const topicsRaw = clean(
              modBlock.querySelector("p.text-muted-foreground")?.textContent,
            );
            const topics = topicsRaw
              ? topicsRaw
                  .split("•")
                  .map((item) => clean(item))
                  .filter(Boolean)
              : [];

            if (modTitle || topics.length > 0) {
              modules.push({
                title: modTitle,
                hours: parseHours(modTitle),
                topics,
              });
            }
          }

          if (optTitle || optCode) {
            electiveOptions.push({
              title: optTitle,
              code: optCode,
              modules,
            });
          }
        }

        courses.push({
          title,
          code,
          category,
          unitCount: electiveOptions.length,
          units: [],
          electiveOptions,
        });
      } else {
        const unitBlocks = Array.from(card.querySelectorAll("div.p-4"));
        const units: UnitModule[] = [];

        for (const unitBlock of unitBlocks) {
          const unitTitle = extractHeadingText(unitBlock.querySelector("h4"));
          const topics = Array.from(unitBlock.querySelectorAll("ul li"))
            .map((li) => clean(li.textContent))
            .filter(Boolean);

          if (unitTitle || topics.length > 0) {
            units.push({
              title: unitTitle,
              hours: parseHours(unitTitle),
              topics,
            });
          }
        }

        courses.push({
          title,
          code,
          category,
          unitCount: units.length,
          units,
        });
      }
    }

    return { creditsTable, totalCredits, courses };
  });

  if (extracted.creditsTable.length === 0 && extracted.courses.length === 0) {
    return null;
  }

  return {
    ...meta,
    scrapedAt: new Date().toISOString(),
    creditsTable: extracted.creditsTable,
    totalCredits: extracted.totalCredits,
    courses: extracted.courses,
  };
}
