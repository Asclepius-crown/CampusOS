import { z } from "zod";

import { fetchWithTimeout, normalizeSafeHttpUrl } from "./safe-url.ts";

export const BOARD_URLS = {
  university: "https://beu-bih.ac.in/notification",
  college: "https://www.gecbuxar.ac.in/category/notices/",
} as const;

export const ALLOWED_NOTICE_HOSTS = {
  university: ["beu-bih.ac.in"],
  college: ["gecbuxar.ac.in"],
} as const;

export type ScrapedNoticeBoard = "university" | "college";

export type ScrapedNoticeItem = {
  id: string;
  board: ScrapedNoticeBoard;
  category: string;
  categoryStyle: { bg: string; text: string };
  date: string;
  title: string;
  summary: string;
  issuer: string;
  referenceNo: string;
  url: string;
};

const UniversityNoticeRowSchema = z.object({
  date: z.string().optional().default(""),
  title: z.string(),
  url: z.string(),
});

const UniversityNoticeRowsSchema = z.array(UniversityNoticeRowSchema);

const UniversityScrapeEnvelopeSchema = z.union([
  UniversityNoticeRowsSchema,
  z.object({
    type: z.literal("notices"),
    rows: UniversityNoticeRowsSchema,
  }),
  z.object({
    type: z.literal("error"),
    message: z.string().optional(),
  }),
]);

export const PdfViewerBridgeMessageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready") }),
  z.object({ type: z.literal("loaded"), numPages: z.number().optional() }),
  z.object({ type: z.literal("error"), message: z.string().optional() }),
]);

export type PdfViewerBridgeMessage = z.infer<typeof PdfViewerBridgeMessageSchema>;

export const BEU_UNIVERSITY_SCRAPE_JS = `(function(){
  try {
    var rows = Array.from(document.querySelectorAll('tr')).map(function(row){
      var cells = Array.from(row.querySelectorAll('td')).map(function(c){
        return (c.innerText || '').replace(/\\s+/g, ' ').trim();
      });
      var link = row.querySelector('a[href]');
      if (!link || cells.length < 2) return null;
      var dateCell = cells.find(function(c){
        return /\\b\\d{1,2}[./-]\\d{1,2}[./-]\\d{2,4}\\b|\\b\\d{1,2}\\s+[A-Za-z]{3,9}[,\\s]+\\d{2,4}\\b/.test(c);
      }) || '';
      var titleCandidates = cells.filter(function(c){
        return c && c !== dateCell && !/^(view|download|open|click here|\\d+)$/i.test(c);
      });
      var title = titleCandidates[0] || cells[1] || cells[0] || '';
      return { date: dateCell, title: title, url: link.href || '' };
    }).filter(function(item){
      return item && item.title && item.url;
    });
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'notices', rows: rows }));
  } catch (e) {
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', message: String(e && e.message ? e.message : e) }));
  }
})(); true;`;

const resolvedPdfUrlCache = new Map<string, string>();

export function isPdfUrl(url: string): boolean {
  return /\.pdf($|\?|#)/i.test(url);
}

export function extractPdfUrlFromHtml(html: string, baseUrl: string): string | null {
  const safeBase = normalizeSafeHttpUrl(baseUrl);
  if (!safeBase) return null;

  const matches = html.matchAll(/(?:href|src|data)\s*=\s*["']([^"']+\.pdf(?:\?[^"']*)?)["']/gi);
  for (const match of matches) {
    const rawCandidate = match[1];
    if (!rawCandidate) continue;
    const resolved = normalizeSafeHttpUrl(rawCandidate, safeBase);
    if (resolved && isPdfUrl(resolved)) return resolved;
  }
  return null;
}

export function parseCollegeNotices(
  html: string,
  categoryStyle: { bg: string; text: string } = { bg: "#DCEEFE", text: "#212123" },
): ScrapedNoticeItem[] {
  const base = new URL(BOARD_URLS.college);
  const notices: ScrapedNoticeItem[] = [];
  const seenUrls = new Set<string>();
  const links = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;

  for (const link of html.matchAll(links)) {
    const rawHref = link[1];
    const rawLabel = link[2];
    if (!rawHref || !rawLabel) continue;

    const title = rawLabel
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#8217;|&rsquo;/g, "’")
      .replace(/\s+/g, " ")
      .trim();

    if (!title || title.length < 12 || /read more|previous|next/i.test(title)) {
      continue;
    }

    const safeHref = normalizeSafeHttpUrl(rawHref, base.href, ALLOWED_NOTICE_HOSTS.college);
    if (!safeHref) continue;

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(safeHref);
    } catch {
      continue;
    }

    if (
      parsedUrl.hostname !== base.hostname ||
      !parsedUrl.pathname.match(/\/(20\d{2})\//) ||
      parsedUrl.pathname.includes("/category/")
    ) {
      continue;
    }

    if (seenUrls.has(safeHref)) continue;
    seenUrls.add(safeHref);

    const matchIndex = link.index ?? 0;
    const date =
      html
        .slice(Math.max(0, matchIndex - 250), matchIndex + link[0].length + 500)
        .match(
          /\b\d{1,2}[\s/-]+[A-Za-z]{3,9}[,\s/-]+\d{2,4}\b|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/,
        )?.[0] ?? "";

    notices.push({
      id: `college-${safeHref}`,
      board: "college",
      category: "NOTICE",
      categoryStyle,
      date,
      title,
      summary: "Official notice. Open the source to view full details.",
      issuer: "Government Engineering College, Buxar",
      referenceNo: "",
      url: safeHref,
    });

    if (notices.length === 50) break;
  }

  return notices;
}

export function parseUniversityNoticeRows(
  rawJson: string,
  categoryStyle: { bg: string; text: string } = { bg: "#DCEEFE", text: "#212123" },
): { ok: true; items: ScrapedNoticeItem[] } | { ok: false; error: string } {
  let decoded: unknown;
  try {
    decoded = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "University notice bridge returned invalid JSON." };
  }

  const parsedPayload = UniversityScrapeEnvelopeSchema.safeParse(decoded);
  if (!parsedPayload.success) {
    return { ok: false, error: "University notice bridge returned an unexpected shape." };
  }

  const envelope = parsedPayload.data;
  if (!Array.isArray(envelope) && envelope.type === "error") {
    return { ok: false, error: envelope.message || "Failed to read university notices." };
  }

  const rows = Array.isArray(envelope) ? envelope : envelope.rows;
  const items: ScrapedNoticeItem[] = [];
  const seenUrls = new Set<string>();

  for (const row of rows) {
    const cleanTitle = row.title.replace(/\s+/g, " ").trim();
    if (!cleanTitle) continue;

    const safeUrl = normalizeSafeHttpUrl(row.url, BOARD_URLS.university);
    if (!safeUrl || seenUrls.has(safeUrl)) continue;
    seenUrls.add(safeUrl);

    items.push({
      id: `university-${safeUrl}`,
      board: "university",
      category: "NOTICE",
      categoryStyle,
      date: row.date.replace(/\s+/g, " ").trim(),
      title: cleanTitle,
      summary: "Official notice. Open the source to view full details.",
      issuer: "Bihar Engineering University",
      referenceNo: "",
      url: safeUrl,
    });

    if (items.length === 50) break;
  }

  return { ok: true, items };
}

export async function resolveNoticePdfUrl(
  rawUrl: string,
  options: { cache?: Map<string, string>; timeoutMs?: number } = {},
): Promise<string | null> {
  const safeUrl = normalizeSafeHttpUrl(rawUrl);
  if (!safeUrl) return null;
  if (isPdfUrl(safeUrl)) return safeUrl;

  const cache = options.cache ?? resolvedPdfUrlCache;
  const cached = cache.get(safeUrl);
  if (cached) return cached;

  try {
    const response = await fetchWithTimeout(safeUrl, { timeoutMs: options.timeoutMs });
    if (!response.ok) return null;
    const pdfUrl = extractPdfUrlFromHtml(await response.text(), safeUrl);
    if (pdfUrl) {
      cache.set(safeUrl, pdfUrl);
    }
    return pdfUrl;
  } catch {
    return null;
  }
}
