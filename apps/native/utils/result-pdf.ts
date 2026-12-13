import { Directory, File, Paths } from "expo-file-system";
import { Platform, Share } from "react-native";

import { type BeuStudentResult, type BeuSubjectResult, getSgpaLabels } from "../lib/beu-result";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderSubjectRows(subjects: BeuSubjectResult[]): string {
  return subjects
    .map(
      (subj) => `
      <tr>
        <td class="center mono">${escapeHtml(subj.code)}</td>
        <td class="left">${escapeHtml(subj.name)}</td>
        <td class="center">${escapeHtml(subj.ese)}</td>
        <td class="center">${escapeHtml(subj.ia)}</td>
        <td class="center bold">${escapeHtml(subj.total)}</td>
        <td class="center bold">${escapeHtml(subj.grade)}</td>
        <td class="center">${escapeHtml(subj.credit)}</td>
      </tr>`,
    )
    .join("");
}

export function buildResultHtml(
  result: BeuStudentResult,
  examName: string,
  semesterRoman: string,
): string {
  const sgpaLabels = getSgpaLabels(examName);
  const practicalSubjects = result.practicalSubjects ?? [];
  const remarks = result.fail_any?.trim() || "PASS";
  const isPass = remarks.toUpperCase() === "PASS";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta
    http-equiv="Content-Security-Policy"
    content="default-src 'none'; style-src 'unsafe-inline';"
  />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes" />
  <title>BEU Result - ${escapeHtml(result.redg_no)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 12px;
      background: #E9ECEF;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #111827;
    }
    .sheet {
      position: relative;
      width: 100%;
      max-width: 794px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1.5px solid #111827;
      padding: 16px 12px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
      overflow: hidden;
    }
    .watermark {
      position: absolute;
      top: 42%;
      left: 50%;
      transform: translate(-50%, -50%) rotate(-28deg);
      font-size: 48px;
      font-weight: 800;
      letter-spacing: 4px;
      color: rgba(185, 28, 28, 0.08);
      white-space: nowrap;
      pointer-events: none;
      user-select: none;
      z-index: 0;
    }
    .content { position: relative; z-index: 1; }
    .header {
      text-align: center;
      border-bottom: 2px solid #111827;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .univ {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .exam-title {
      margin: 4px 0 0;
      font-size: 13px;
      font-weight: 700;
      color: #B91C1C;
      text-transform: uppercase;
    }
    table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      margin-bottom: 12px;
      font-size: 11px;
    }
    th, td {
      border: 1px solid #1F2937;
      padding: 6px 5px;
      vertical-align: middle;
      overflow-wrap: break-word;
      word-wrap: break-word;
    }
    th {
      background: #F3F4F6;
      font-weight: 700;
      text-align: center;
    }
    @media (max-width: 600px) {
      body { padding: 8px; }
      .sheet { padding: 12px 8px; }
      .univ { font-size: 15px; }
      .exam-title { font-size: 11px; }
      table { font-size: 9.5px; }
      th, td { padding: 4px 3px; }
      .mono { font-size: 9px; }
      .sgpa-table { font-size: 8.5px; }
      .sgpa-table th, .sgpa-table td { padding: 4px 2px; }
    }
    .section-bar {
      background: #374151;
      color: #FFFFFF;
      font-size: 11.5px;
      font-weight: 700;
      padding: 6px 10px;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .center { text-align: center; }
    .left { text-align: left; }
    .bold { font-weight: 700; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; }
    .remarks-box {
      border: 1px solid #1F2937;
      padding: 8px 10px;
      font-size: 12px;
      margin-bottom: 12px;
      background: #FAFAFA;
    }
    .remarks-val {
      font-weight: 800;
      color: ${isPass ? "#15803D" : "#B91C1C"};
      margin-left: 6px;
    }
    .notes {
      font-size: 10.5px;
      color: #374151;
      line-height: 1.5;
      margin: 0;
      padding-left: 16px;
    }
    .notes-title {
      font-size: 11px;
      font-weight: 700;
      margin: 0 0 4px;
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .sheet { border: 1.5px solid #000; box-shadow: none; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="watermark">WEB COPY</div>
    <div class="content">
      <div class="header">
        <h1 class="univ">Bihar Engineering University, Patna</h1>
        <p class="exam-title">${escapeHtml(examName)}</p>
      </div>

      <table>
        <tbody>
          <tr>
            <td colspan="2"><strong>Semester:</strong> ${escapeHtml(semesterRoman)}</td>
            <td colspan="2"><strong>Examination (Month/Year):</strong> ${escapeHtml(result.exam_held)}</td>
          </tr>
          <tr>
            <td><strong>Registration No:</strong></td>
            <td colspan="3" class="bold mono">${escapeHtml(result.redg_no)}</td>
          </tr>
          <tr>
            <td><strong>Student Name:</strong></td>
            <td colspan="3" class="bold">${escapeHtml(result.name)}</td>
          </tr>
          <tr>
            <td><strong>Father's Name:</strong></td>
            <td>${escapeHtml(result.father_name)}</td>
            <td><strong>Mother's Name:</strong></td>
            <td>${escapeHtml(result.mother_name)}</td>
          </tr>
          <tr>
            <td><strong>College Name:</strong></td>
            <td colspan="3">${escapeHtml(result.college_code)} - ${escapeHtml(result.college_name)}</td>
          </tr>
          <tr>
            <td><strong>Course Name:</strong></td>
            <td colspan="3">${escapeHtml(result.course_code)} - ${escapeHtml(result.course)}</td>
          </tr>
        </tbody>
      </table>

      <div class="section-bar">Theory</div>
      <table>
        <colgroup>
          <col style="width: 14%;" />
          <col style="width: 36%;" />
          <col style="width: 9%;" />
          <col style="width: 8%;" />
          <col style="width: 11%;" />
          <col style="width: 11%;" />
          <col style="width: 11%;" />
        </colgroup>
        <thead>
          <tr>
            <th>Code</th>
            <th>Subject Name</th>
            <th>ESE</th>
            <th>IA</th>
            <th>Total</th>
            <th>Grade</th>
            <th>Credit</th>
          </tr>
        </thead>
        <tbody>
          ${renderSubjectRows(result.theorySubjects ?? [])}
        </tbody>
      </table>

      ${
        practicalSubjects.length > 0
          ? `<div class="section-bar">Practical</div>
      <table>
        <colgroup>
          <col style="width: 14%;" />
          <col style="width: 36%;" />
          <col style="width: 9%;" />
          <col style="width: 8%;" />
          <col style="width: 11%;" />
          <col style="width: 11%;" />
          <col style="width: 11%;" />
        </colgroup>
        <thead>
          <tr>
            <th>Code</th>
            <th>Subject Name</th>
            <th>ESE</th>
            <th>IA</th>
            <th>Total</th>
            <th>Grade</th>
            <th>Credit</th>
          </tr>
        </thead>
        <tbody>
          ${renderSubjectRows(practicalSubjects)}
        </tbody>
      </table>`
          : ""
      }

      <div class="section-bar">SGPA / CGPA</div>
      <table class="sgpa-table">
        <colgroup>
          <col style="width: 15%;" />
          ${sgpaLabels.map(() => `<col style="width: ${(72 / sgpaLabels.length).toFixed(2)}%;" />`).join("")}
          <col style="width: 13%;" />
        </colgroup>
        <thead>
          <tr>
            <th>Sem</th>
            ${sgpaLabels.map((lbl) => `<th>${escapeHtml(lbl)}</th>`).join("")}
            <th>CGPA</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>SGPA</th>
            ${sgpaLabels
              .map((_, idx) => `<td class="center">${escapeHtml(result.sgpa?.[idx] ?? "-")}</td>`)
              .join("")}
            <td class="center bold">${escapeHtml(result.cgpa ?? "-")}</td>
          </tr>
        </tbody>
      </table>

      <div class="remarks-box">
        <strong>Remarks:</strong>
        <span class="remarks-val">${escapeHtml(remarks)}</span>
      </div>

      <p class="notes-title">Note:</p>
      <ul class="notes">
        <li>ESE: End Semester Exam | IA: Internal Assessment | SGPA: Semester Grade Point Average | CGPA: Cumulative Grade Point Average</li>
        <li>AB: Absent | NA: Not Applicable | N/A: Not Available | NE: Not Eligible | *: Passed Under Regulation (UR) | CA: Cancellation | UMC: Unfair Mean Case</li>
        <li><strong>WEB COPY</strong>: Not valid for official purpose. University does not own for errors or omissions, if any, in the statement.</li>
      </ul>
    </div>
  </div>
</body>
</html>`;
}

// --- Pure-TypeScript PDF 1.4 Generator (A4: 595.28 x 841.89 pt) ---

function pdfSafeText(value: unknown): string {
  return String(value ?? "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = String(text ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!clean) return [""];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word.length > maxChars ? word.slice(0, maxChars) : word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word.length > maxChars ? word.slice(0, maxChars) : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

class PdfPageBuilder {
  private ops: string[] = [];
  private y = 800;
  readonly pageWidth = 595.28;
  readonly margin = 32;
  readonly contentWidth = 595.28 - 64;

  get currentY(): number {
    return this.y;
  }

  moveDown(dy: number): void {
    this.y -= dy;
  }

  drawText(
    text: string,
    x: number,
    y: number,
    options: {
      size?: number;
      bold?: boolean;
      align?: "left" | "center" | "right";
      maxWidth?: number;
      gray?: number;
    } = {},
  ): void {
    const size = options.size ?? 9;
    const font = options.bold ? "F2" : "F1";
    const safe = pdfSafeText(text);
    const approxWidth = safe.length * size * 0.5;
    let tx = x;
    if (options.align === "center" && options.maxWidth !== undefined) {
      tx = x + Math.max(0, (options.maxWidth - approxWidth) / 2);
    } else if (options.align === "right" && options.maxWidth !== undefined) {
      tx = x + Math.max(0, options.maxWidth - approxWidth);
    }
    const gray = options.gray ?? 0.08;
    this.ops.push(
      `BT /${font} ${size} Tf ${gray} g 1 0 0 1 ${tx.toFixed(2)} ${y.toFixed(2)} Tm (${safe}) Tj ET`,
    );
  }

  drawRect(x: number, y: number, w: number, h: number, fillGray?: number, strokeGray = 0.2): void {
    if (fillGray !== undefined) {
      this.ops.push(
        `${fillGray} g ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`,
      );
    }
    this.ops.push(
      `${strokeGray} G 0.6 w ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`,
    );
  }

  drawLine(x1: number, y1: number, x2: number, y2: number, gray = 0.2, width = 0.6): void {
    this.ops.push(
      `${gray} G ${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`,
    );
  }

  toStream(): string {
    return this.ops.join("\n");
  }
}

export function buildResultPdfBytes(
  result: BeuStudentResult,
  examName: string,
  semesterRoman: string,
): Uint8Array {
  const pages: PdfPageBuilder[] = [];
  let page = new PdfPageBuilder();
  pages.push(page);

  const startNewPage = () => {
    page = new PdfPageBuilder();
    pages.push(page);
  };

  const ensureSpace = (needed: number) => {
    if (page.currentY - needed < 42) {
      startNewPage();
    }
  };

  // Outer border & Header
  page.drawText("BIHAR ENGINEERING UNIVERSITY, PATNA", page.margin, page.currentY, {
    size: 14,
    bold: true,
    align: "center",
    maxWidth: page.contentWidth,
    gray: 0.05,
  });
  page.moveDown(16);
  page.drawText(examName.toUpperCase(), page.margin, page.currentY, {
    size: 10,
    bold: true,
    align: "center",
    maxWidth: page.contentWidth,
    gray: 0.2,
  });
  page.moveDown(8);
  page.drawLine(
    page.margin,
    page.currentY,
    page.margin + page.contentWidth,
    page.currentY,
    0.1,
    1.1,
  );
  page.moveDown(14);

  // Student info rows
  const infoRows: [string, string][] = [
    ["Semester / Exam Held", `${semesterRoman}   |   ${result.exam_held || "-"}`],
    ["Registration No", result.redg_no || "-"],
    ["Student Name", result.name || "-"],
    ["Father's / Mother's Name", `${result.father_name || "-"} / ${result.mother_name || "-"}`],
    ["College", `${result.college_code || ""} - ${result.college_name || ""}`],
    ["Course", `${result.course_code || ""} - ${result.course || ""}`],
  ];

  const labelColW = 135;
  const valColW = page.contentWidth - labelColW;
  for (const [label, val] of infoRows) {
    const wrapped = wrapText(val, 68);
    const rowH = Math.max(18, wrapped.length * 11 + 7);
    ensureSpace(rowH);
    const topY = page.currentY;
    page.drawRect(page.margin, topY - rowH, labelColW, rowH, 0.95);
    page.drawRect(page.margin + labelColW, topY - rowH, valColW, rowH);
    page.drawText(label, page.margin + 6, topY - 12, { size: 8.5, bold: true });
    wrapped.forEach((line, idx) => {
      page.drawText(line, page.margin + labelColW + 6, topY - 12 - idx * 11, {
        size: 8.5,
        bold: label === "Registration No" || label === "Student Name",
      });
    });
    page.moveDown(rowH);
  }
  page.moveDown(12);

  // Subject table renderer
  const drawSubjectSection = (title: string, subjects: BeuSubjectResult[]) => {
    ensureSpace(44);
    const barH = 18;
    page.drawRect(page.margin, page.currentY - barH, page.contentWidth, barH, 0.22);
    page.drawText(title, page.margin + 8, page.currentY - 12.5, {
      size: 9,
      bold: true,
      gray: 1,
    });
    page.moveDown(barH);

    const cols = [
      { label: "Code", w: 64, align: "center" as const },
      { label: "Subject Name", w: 237, align: "left" as const },
      { label: "ESE", w: 42, align: "center" as const },
      { label: "IA", w: 40, align: "center" as const },
      { label: "Total", w: 46, align: "center" as const },
      { label: "Grade", w: 50, align: "center" as const },
      { label: "Credit", w: 52.28, align: "center" as const },
    ];

    const drawHeaderRow = () => {
      const hh = 18;
      let cx = page.margin;
      for (const col of cols) {
        page.drawRect(cx, page.currentY - hh, col.w, hh, 0.93);
        page.drawText(col.label, cx + 4, page.currentY - 12, {
          size: 8,
          bold: true,
          align: col.align,
          maxWidth: col.w - 8,
        });
        cx += col.w;
      }
      page.moveDown(hh);
    };

    drawHeaderRow();

    for (const subj of subjects) {
      const nameLines = wrapText(subj.name, 42);
      const rh = Math.max(17, nameLines.length * 10 + 7);
      if (page.currentY - rh < 44) {
        startNewPage();
        drawHeaderRow();
      }
      const topY = page.currentY;
      const cells = [
        String(subj.code ?? ""),
        "",
        String(subj.ese ?? ""),
        String(subj.ia ?? ""),
        String(subj.total ?? ""),
        String(subj.grade ?? ""),
        String(subj.credit ?? ""),
      ];
      let cx = page.margin;
      cols.forEach((col, i) => {
        page.drawRect(cx, topY - rh, col.w, rh);
        if (i === 1) {
          nameLines.forEach((line, li) => {
            page.drawText(line, cx + 5, topY - 11.5 - li * 10, { size: 8 });
          });
        } else {
          page.drawText(cells[i] ?? "", cx + 3, topY - 11.5, {
            size: 8,
            bold: i === 4 || i === 5,
            align: col.align,
            maxWidth: col.w - 6,
          });
        }
        cx += col.w;
      });
      page.moveDown(rh);
    }
    page.moveDown(12);
  };

  drawSubjectSection("THEORY", result.theorySubjects ?? []);
  if (result.practicalSubjects && result.practicalSubjects.length > 0) {
    drawSubjectSection("PRACTICAL", result.practicalSubjects);
  }

  // SGPA / CGPA table
  const sgpaLabels = getSgpaLabels(examName);
  ensureSpace(64);
  const barH = 18;
  page.drawRect(page.margin, page.currentY - barH, page.contentWidth, barH, 0.22);
  page.drawText("SGPA / CGPA", page.margin + 8, page.currentY - 12.5, {
    size: 9,
    bold: true,
    gray: 1,
  });
  page.moveDown(barH);

  const firstColW = 72;
  const cgpaColW = 68;
  const semColW = (page.contentWidth - firstColW - cgpaColW) / sgpaLabels.length;
  const rowH = 18;

  // SGPA header
  let cx = page.margin;
  page.drawRect(cx, page.currentY - rowH, firstColW, rowH, 0.93);
  page.drawText("Semester", cx + 4, page.currentY - 12, {
    size: 8,
    bold: true,
    align: "center",
    maxWidth: firstColW - 8,
  });
  cx += firstColW;
  for (const lbl of sgpaLabels) {
    page.drawRect(cx, page.currentY - rowH, semColW, rowH, 0.93);
    page.drawText(lbl, cx + 2, page.currentY - 12, {
      size: 8,
      bold: true,
      align: "center",
      maxWidth: semColW - 4,
    });
    cx += semColW;
  }
  page.drawRect(cx, page.currentY - rowH, cgpaColW, rowH, 0.93);
  page.drawText("Cur. CGPA", cx + 2, page.currentY - 12, {
    size: 8,
    bold: true,
    align: "center",
    maxWidth: cgpaColW - 4,
  });
  page.moveDown(rowH);

  // SGPA values
  cx = page.margin;
  page.drawRect(cx, page.currentY - rowH, firstColW, rowH, 0.96);
  page.drawText("SGPA", cx + 4, page.currentY - 12, {
    size: 8,
    bold: true,
    align: "center",
    maxWidth: firstColW - 8,
  });
  cx += firstColW;
  sgpaLabels.forEach((_, idx) => {
    page.drawRect(cx, page.currentY - rowH, semColW, rowH);
    page.drawText(String(result.sgpa?.[idx] ?? "-"), cx + 2, page.currentY - 12, {
      size: 8,
      align: "center",
      maxWidth: semColW - 4,
    });
    cx += semColW;
  });
  page.drawRect(cx, page.currentY - rowH, cgpaColW, rowH);
  page.drawText(String(result.cgpa ?? "-"), cx + 2, page.currentY - 12, {
    size: 8.5,
    bold: true,
    align: "center",
    maxWidth: cgpaColW - 4,
  });
  page.moveDown(rowH + 12);

  // Remarks & Notes
  ensureSpace(64);
  const remarks = result.fail_any?.trim() || "PASS";
  page.drawRect(page.margin, page.currentY - 22, page.contentWidth, 22, 0.97);
  page.drawText(`Remarks: ${remarks}`, page.margin + 8, page.currentY - 14, {
    size: 9,
    bold: true,
  });
  page.moveDown(34);

  const notes = [
    "Note: ESE: End Semester Exam | IA: Internal Assessment | SGPA: Semester Grade Point Average | CGPA: Cumulative Grade Point Average",
    "AB: Absent | NA: Not Applicable | N/A: Not Available | NE: Not Eligible | *: Passed Under Regulation (UR) | CA: Cancellation | UMC: Unfair Mean Case",
    "WEB COPY: Not valid for official purpose. University does not own for errors or omissions, if any, in the statement.",
  ];
  for (const note of notes) {
    for (const line of wrapText(note, 96)) {
      ensureSpace(12);
      page.drawText(line, page.margin, page.currentY, { size: 7.5, gray: 0.3 });
      page.moveDown(10);
    }
  }

  // Assemble PDF 1.4 document
  const objects: string[] = [];
  const pageObjIds: number[] = [];
  // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(""); // placeholder for 2 0 obj (Pages)
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  let nextId = 5;
  for (const p of pages) {
    const stream = p.toStream();
    const contentId = nextId++;
    const pageId = nextId++;
    pageObjIds.push(pageId);
    objects.push(
      `${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    );
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`,
    );
  }
  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>\nendobj\n`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function buildResultPdfFilename(
  regNo: string | number,
  semesterRoman: string | number,
): string {
  const safeReg = String(regNo ?? "").replace(/[^a-zA-Z0-9_-]/g, "") || "Student";
  const safeSem = String(semesterRoman ?? "").replace(/[^a-zA-Z0-9_-]/g, "") || "Result";
  return `BEU_Result_${safeReg}_Sem${safeSem}.pdf`;
}

export async function saveResultPdfToDevice(
  result: BeuStudentResult,
  examName: string,
  semesterRoman: string,
): Promise<"saved" | "shared" | "cancelled"> {
  const filename = buildResultPdfFilename(result.redg_no, semesterRoman);
  const pdfBytes = buildResultPdfBytes(result, examName, semesterRoman);

  if (Platform.OS === "web") {
    const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return "saved";
  }

  const cachedFile = new File(Paths.cache, filename);
  cachedFile.create({ intermediates: true, overwrite: true });
  await cachedFile.write(pdfBytes);

  if (Platform.OS === "ios") {
    const res = await Share.share({
      url: cachedFile.uri,
      title: filename,
    });
    return res.action === Share.dismissedAction ? "cancelled" : "shared";
  }

  try {
    const dir = await Directory.pickDirectoryAsync();
    try {
      await cachedFile.copy(dir, { overwrite: true });
    } catch {
      const destFile = dir.createFile(filename, "application/pdf");
      await destFile.write(pdfBytes);
    }
    return "saved";
  } catch (error) {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    if (message.includes("cancel") || message.includes("dismiss")) {
      return "cancelled";
    }
    throw error;
  }
}
