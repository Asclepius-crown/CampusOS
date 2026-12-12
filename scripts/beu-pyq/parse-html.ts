export type ParsedPaperHeader = {
  university: string | null;
  examTitle: string | null;
  subjectTitle: string | null;
  time: string | null;
  code: string | null;
  fullMarks: string | null;
};

export type ParsedQuestionItem = {
  text: string;
  options?: string[];
  marks?: string;
  freq?: number;
  hasImage?: boolean;
  hasTable?: boolean;
};

export type ParsedQuestionBlock = {
  title: string;
  marks: string | null;
  items: ParsedQuestionItem[];
};

export type ParsedPaper = {
  header: ParsedPaperHeader;
  instructions: string[];
  questions: ParsedQuestionBlock[];
  hasRichHtml: boolean;
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  times: "×",
  divide: "÷",
  plusmn: "±",
  deg: "°",
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  theta: "θ",
  lambda: "λ",
  mu: "μ",
  pi: "π",
  sigma: "σ",
  omega: "ω",
  Omega: "Ω",
  Delta: "Δ",
  Sigma: "Σ",
  infin: "∞",
  le: "≤",
  ge: "≥",
  ne: "≠",
  approx: "≈",
  rarr: "→",
  larr: "←",
  harr: "↔",
  sup2: "²",
  sup3: "³",
};

const SUPERSCRIPTS: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "+": "⁺",
  "-": "⁻",
  "=": "⁼",
  "(": "⁽",
  ")": "⁾",
  n: "ⁿ",
  i: "ⁱ",
};

const SUBSCRIPTS: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
  "+": "₊",
  "-": "₋",
  "=": "₌",
  "(": "₍",
  ")": "₎",
};

function toScript(text: string, map: Record<string, string>, fallbackPrefix: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const converted = [...trimmed].map((ch) => map[ch]);
  if (converted.every(Boolean)) {
    return converted.join("");
  }
  return `${fallbackPrefix}${trimmed}`;
}

export function decodeHtmlEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z0-9]+);/g, (full, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    return NAMED_ENTITIES[entity] ?? full;
  });
}

export function htmlToCleanText(html: string): string {
  let out = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<sup[^>]*>([\s\S]*?)<\/sup>/gi, (_m, inner: string) =>
      toScript(htmlToCleanText(inner), SUPERSCRIPTS, "^"),
    )
    .replace(/<sub[^>]*>([\s\S]*?)<\/sub>/gi, (_m, inner: string) =>
      toScript(htmlToCleanText(inner), SUBSCRIPTS, "_"),
    )
    .replace(/<img[^>]*>/gi, " [Diagram] ")
    .replace(/<[^>]+>/g, " ");

  out = decodeHtmlEntities(out);
  return out
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/**
 * Finds balanced inner HTML of elements matching a given opening tag & class substring.
 */
function extractBlocksByClass(html: string, tagName: string, classNeedle: string): string[] {
  const results: string[] = [];
  const openRe = new RegExp(`<${tagName}\\b[^>]*class=["'][^"']*\\b${classNeedle}\\b[^"']*["'][^>]*>`, "gi");
  const tagRe = new RegExp(`<(\\/?)${tagName}\\b[^>]*>`, "gi");

  let match: RegExpExecArray | null;
  while ((match = openRe.exec(html)) !== null) {
    const startIdx = match.index + match[0].length;
    tagRe.lastIndex = startIdx;
    let depth = 1;
    let tagMatch: RegExpExecArray | null;
    while ((tagMatch = tagRe.exec(html)) !== null) {
      const isClosing = tagMatch[1] === "/";
      const isSelfClosing = tagMatch[0].endsWith("/>");
      if (!isSelfClosing) {
        depth += isClosing ? -1 : 1;
      }
      if (depth === 0) {
        results.push(html.slice(match.index, tagMatch.index + tagMatch[0].length));
        openRe.lastIndex = tagMatch.index + tagMatch[0].length;
        break;
      }
    }
  }
  return results;
}

function extractDirectText(html: string, pattern: RegExp): string | null {
  const m = pattern.exec(html);
  if (!m) return null;
  const text = htmlToCleanText(m[1]);
  return text || null;
}

function extractListItems(listHtml: string): string[] {
  const items: string[] = [];
  const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
  let m: RegExpExecArray | null;
  while ((m = liRe.exec(listHtml)) !== null) {
    const text = htmlToCleanText(m[1]);
    if (text) items.push(text);
  }
  return items;
}

function parseSubQuestionLi(liHtml: string): ParsedQuestionItem | null {
  const hasImage = /<img\b/i.test(liHtml);
  const hasTable = /<table\b/i.test(liHtml);
  const freqMatch = /data-freq=["'](\d+)["']/i.exec(liHtml);
  const freq = freqMatch ? Number.parseInt(freqMatch[1], 10) : undefined;

  let marks: string | undefined;
  let bodyHtml = liHtml.replace(/<span\b[^>]*class=["'][^"']*\bmarks\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi, (_m, inner: string) => {
    const clean = htmlToCleanText(inner);
    if (clean) marks = clean;
    return "";
  });

  const optionsBlocks = extractBlocksByClass(bodyHtml, "ol", "options-list");
  let options: string[] | undefined;
  if (optionsBlocks.length > 0) {
    const extracted = extractListItems(optionsBlocks[0]);
    if (extracted.length > 0) {
      options = extracted;
    }
    for (const optBlock of optionsBlocks) {
      bodyHtml = bodyHtml.replace(optBlock, "");
    }
  }

  const text = htmlToCleanText(bodyHtml);
  if (!text && !options?.length) return null;

  return {
    text: text || "[See diagram / table]",
    ...(options ? { options } : {}),
    ...(marks ? { marks } : {}),
    ...(freq !== undefined && Number.isFinite(freq) ? { freq } : {}),
    ...(hasImage ? { hasImage: true } : {}),
    ...(hasTable ? { hasTable: true } : {}),
  };
}

export function parsePaperHtml(rawHtml: string): ParsedPaper {
  const hasRichHtml = /<(img|table|pre)\b/i.test(rawHtml);

  const headerBlocks = extractBlocksByClass(rawHtml, "header", "paper-header");
  const headerHtml = headerBlocks[0] ?? "";

  const university = extractDirectText(headerHtml, /<div\b[^>]*class=["'][^"']*\bpaper-university\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  const examTitle = extractDirectText(headerHtml, /<div\b[^>]*class=["'][^"']*\bpaper-exam-title\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  const subjectTitle = extractDirectText(headerHtml, /<h3\b[^>]*>([\s\S]*?)<\/h3>/i);

  let time: string | null = null;
  let code: string | null = null;
  let fullMarks: string | null = null;

  const detailsMatch = /<div\b[^>]*class=["'][^"']*\bpaper-details\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i.exec(headerHtml);
  if (detailsMatch) {
    const spanRe = /<span\b[^>]*>([\s\S]*?)<\/span>/gi;
    let sm: RegExpExecArray | null;
    while ((sm = spanRe.exec(detailsMatch[1])) !== null) {
      const txt = htmlToCleanText(sm[1]);
      if (/^time\s*:/i.test(txt)) time = txt.replace(/^time\s*:\s*/i, "").trim();
      else if (/^code\s*:/i.test(txt)) code = txt.replace(/^code\s*:\s*/i, "").trim();
      else if (/full\s*marks\s*:/i.test(txt)) fullMarks = txt.replace(/^full\s*marks\s*:\s*/i, "").trim();
    }
  }

  const instrBlocks = extractBlocksByClass(rawHtml, "div", "paper-instructions");
  const instructions = instrBlocks.length > 0 ? extractListItems(instrBlocks[0]) : [];

  const qBlocks = extractBlocksByClass(rawHtml, "div", "question-block");
  const questions: ParsedQuestionBlock[] = [];

  for (const blockHtml of qBlocks) {
    const titleBlock = extractBlocksByClass(blockHtml, "div", "question-title")[0] ?? "";
    let marks: string | null = null;
    const titleWithoutMarks = titleBlock.replace(
      /<span\b[^>]*class=["'][^"']*\bmarks\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi,
      (_m, inner: string) => {
        const clean = htmlToCleanText(inner);
        if (clean) marks = clean;
        return "";
      },
    );
    const title = htmlToCleanText(titleWithoutMarks);

    const items: ParsedQuestionItem[] = [];
    const subQuestionLis = extractBlocksByClass(blockHtml, "li", "sub-question");
    if (subQuestionLis.length > 0) {
      for (const liHtml of subQuestionLis) {
        const parsed = parseSubQuestionLi(liHtml);
        if (parsed) items.push(parsed);
      }
    } else {
      // Fallback: extract body text if no <li class="sub-question"> exists
      const bodyBlocks = extractBlocksByClass(blockHtml, "ol", "question-body");
      if (bodyBlocks.length > 0) {
        for (const text of extractListItems(bodyBlocks[0])) {
          items.push({ text });
        }
      } else {
        const stripped = blockHtml.replace(titleBlock, "");
        const fallbackText = htmlToCleanText(stripped);
        if (fallbackText) {
          items.push({
            text: fallbackText,
            ...( /<img\b/i.test(stripped) ? { hasImage: true } : {} ),
            ...( /<table\b/i.test(stripped) ? { hasTable: true } : {} ),
          });
        }
      }
    }

    if (title || items.length > 0) {
      questions.push({
        title: title || "Question",
        marks,
        items,
      });
    }
  }

  return {
    header: {
      university,
      examTitle,
      subjectTitle,
      time,
      code,
      fullMarks,
    },
    instructions,
    questions,
    hasRichHtml,
  };
}
