import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

export const BEU_BASE_URL = "https://beu-bih.ac.in";
export const BEU_API_BASE = `${BEU_BASE_URL}/backend/v1`;
export const BEU_TURNSTILE_SITEKEY = "0x4AAAAAADn09PiriH4xxgIz";

export interface BeuExamItem {
  id: number;
  courseid: number;
  examName: string;
  publishDate: string;
  session: string;
  batchYear: string;
  semId: number;
  examHeld: string;
  examId: string;
}

export interface BeuCourseExams {
  courseid: number;
  courseName: string;
  exams: BeuExamItem[];
}

export interface BeuSubjectResult {
  code: string;
  name: string;
  ese: string | number;
  ia: string | number;
  total: string | number;
  grade: string;
  credit: string | number;
}

export interface BeuStudentResult {
  exam_held: string;
  redg_no: string;
  name: string;
  father_name: string;
  mother_name: string;
  college_code: string;
  college_name: string;
  course_code: string;
  course: string;
  theorySubjects: BeuSubjectResult[];
  practicalSubjects?: BeuSubjectResult[];
  sgpa: (string | number | null)[];
  cgpa: string | number | null;
  fail_any?: string | null;
}

export interface SelectedBeuExam {
  examName: string;
  semester: number;
  batchYear: string;
  session: string;
  examHeld: string;
  examId: string;
  publishDate?: string;
}

export const DEFAULT_BEU_EXAM: SelectedBeuExam = {
  examName: "B.Tech 6th Semester Examination 2026",
  semester: 6,
  batchYear: "2026",
  session: "2026",
  examHeld: "October/2026",
  examId: "260106",
};

const ROMAN_SEMESTERS: Record<number, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
  5: "V",
  6: "VI",
  7: "VII",
  8: "VIII",
  9: "IX",
  10: "X",
};

export function toRomanSemester(semester: number): string {
  return ROMAN_SEMESTERS[semester] ?? String(semester);
}

export function getSgpaLabels(examName: string): string[] {
  const lower = examName.toLowerCase();
  const count =
    lower.includes("m.tech") || lower.includes("mtech") || lower.includes("mba")
      ? 4
      : lower.includes("b.arch") || lower.includes("barch")
        ? 10
        : 8;
  return ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"].slice(0, count);
}

const BEU_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  Referer: `${BEU_BASE_URL}/`,
  Origin: BEU_BASE_URL,
};

export async function fetchBeuResultExams(): Promise<BeuCourseExams[]> {
  const response = await fetch(`${BEU_API_BASE}/result/sem-get`, {
    headers: BEU_HEADERS,
  });
  if (!response.ok) {
    throw new Error(`Failed to load BEU exams (${response.status})`);
  }
  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Unexpected response from BEU exam list.");
  }
  return data as BeuCourseExams[];
}

export async function fetchBeuResultToken(captchaToken: string): Promise<string> {
  const url = `${BEU_API_BASE}/result/token?captcha=${encodeURIComponent(captchaToken)}`;
  const response = await fetch(url, {
    headers: BEU_HEADERS,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    token?: string;
    message?: string;
  };
  if (!response.ok || !payload.token) {
    throw new Error(payload.message || "CAPTCHA verification failed. Please try again.");
  }
  return payload.token;
}

export async function fetchBeuStudentResult(params: {
  exam: SelectedBeuExam;
  regNo: string;
  captchaToken: string;
}): Promise<BeuStudentResult> {
  const trimmedRegNo = params.regNo.trim();
  if (!trimmedRegNo) {
    throw new Error("Please enter your Registration Number.");
  }
  if (!params.captchaToken) {
    throw new Error("Please complete the CAPTCHA verification.");
  }

  const resultToken = await fetchBeuResultToken(params.captchaToken);
  const query = new URLSearchParams({
    year: params.exam.batchYear.trim(),
    redg_no: trimmedRegNo,
    semester: toRomanSemester(params.exam.semester),
    exam_held: params.exam.examHeld.trim(),
    exam_id: params.exam.examId.trim(),
    token: resultToken,
  });

  const response = await fetch(`${BEU_API_BASE}/result/get-result?${query.toString()}`, {
    headers: BEU_HEADERS,
  });
  const payload = (await response.json().catch(() => ({}))) as {
    status?: number;
    message?: string;
    data?: BeuStudentResult;
  };

  if (!response.ok || payload.status !== 200 || !payload.data) {
    throw new Error(
      payload.message || "Result not found for this Registration Number and Examination.",
    );
  }

  return payload.data;
}

export function buildTurnstileHtml(sitekey: string = BEU_TURNSTILE_SITEKEY): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad" async defer></script>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #turnstile-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 68px;
    }
    .status {
      font-size: 12px;
      color: #5C5C5C;
      text-align: center;
    }
  </style>
</head>
<body>
  <div id="turnstile-wrap">
    <div id="turnstile-container"></div>
  </div>
  <script>
    function post(payload) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(payload));
      }
    }
    var widgetId = null;
    window.onTurnstileLoad = function () {
      try {
        widgetId = turnstile.render("#turnstile-container", {
          sitekey: "${sitekey}",
          theme: "light",
          callback: function (token) {
            post({ type: "token", token: token });
          },
          "expired-callback": function () {
            post({ type: "expired" });
          },
          "error-callback": function () {
            post({ type: "error" });
          }
        });
        post({ type: "ready" });
      } catch (e) {
        post({ type: "error", message: String(e) });
      }
    };
    window.resetTurnstile = function () {
      if (typeof turnstile !== "undefined" && widgetId !== null) {
        turnstile.reset(widgetId);
      }
    };
  </script>
</body>
</html>`;
}

const REG_NO_STORAGE_KEY = "campusos.beu.lastRegNo";
const REG_NO_FILE = new File(Paths.document, "beu-last-reg-no.txt");

export async function readSavedRegNo(): Promise<string> {
  try {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        return localStorage.getItem(REG_NO_STORAGE_KEY) ?? "";
      }
      return "";
    }
    if (!REG_NO_FILE.exists) return "";
    return (await REG_NO_FILE.text()).trim();
  } catch {
    return "";
  }
}

export async function writeSavedRegNo(regNo: string): Promise<void> {
  try {
    const trimmed = regNo.trim();
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(REG_NO_STORAGE_KEY, trimmed);
      }
      return;
    }
    REG_NO_FILE.create({ intermediates: true, overwrite: true });
    REG_NO_FILE.write(trimmed);
  } catch {
    // Ignore persistence errors
  }
}

export interface SavedRegistration {
  regNo: string;
  name: string;
  course: string;
}

const SAVED_REGS_KEY = "campusos.beu.savedRegistrations";
const SAVED_REGS_FILE = new File(Paths.document, "beu-saved-registrations.json");

export async function readSavedRegistrations(): Promise<SavedRegistration[]> {
  try {
    let raw = "";
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        raw = localStorage.getItem(SAVED_REGS_KEY) ?? "";
      }
    } else if (SAVED_REGS_FILE.exists) {
      raw = await SAVED_REGS_FILE.text();
    }
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedRegistration =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as SavedRegistration).regNo === "string",
    );
  } catch {
    return [];
  }
}

export async function upsertSavedRegistration(
  entry: SavedRegistration,
): Promise<SavedRegistration[]> {
  const existing = await readSavedRegistrations();
  const next = [entry, ...existing.filter((item) => item.regNo !== entry.regNo)].slice(0, 5);
  try {
    const serialized = JSON.stringify(next);
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(SAVED_REGS_KEY, serialized);
      }
    } else {
      SAVED_REGS_FILE.create({ intermediates: true, overwrite: true });
      SAVED_REGS_FILE.write(serialized);
    }
  } catch {
    // Ignore persistence errors
  }
  return next;
}
