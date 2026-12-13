import {
  BEU_API_BASE,
  BEU_BASE_URL,
  BEU_TURNSTILE_SITEKEY,
  BeuCourseExamsArraySchema,
  BeuResultResponseSchema,
  BeuTokenResponseSchema,
  buildTurnstileHtml,
  TurnstileBridgeMessageSchema,
  type BeuCourseExams,
  type BeuExamItem,
  type BeuStudentResult,
  type BeuSubjectResult,
  type TurnstileBridgeMessage,
} from "../utils/beu-result-validation";
import { fetchWithTimeout } from "../utils/safe-url";
import { readStoredJson, readStoredText, writeStoredJson, writeStoredText } from "../utils/storage";

export {
  BEU_API_BASE,
  BEU_BASE_URL,
  BEU_TURNSTILE_SITEKEY,
  buildTurnstileHtml,
  TurnstileBridgeMessageSchema,
  type BeuCourseExams,
  type BeuExamItem,
  type BeuStudentResult,
  type BeuSubjectResult,
  type TurnstileBridgeMessage,
};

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
  const response = await fetchWithTimeout(`${BEU_API_BASE}/result/sem-get`, {
    headers: BEU_HEADERS,
  });
  if (!response.ok) {
    throw new Error(`Failed to load BEU exams (${response.status})`);
  }
  const data: unknown = await response.json();
  const parsed = BeuCourseExamsArraySchema.safeParse(data);
  if (!parsed.success) {
    throw new Error("Unexpected response from BEU exam list.");
  }
  return parsed.data;
}

export async function fetchBeuResultToken(captchaToken: string): Promise<string> {
  const url = `${BEU_API_BASE}/result/token?captcha=${encodeURIComponent(captchaToken)}`;
  const response = await fetchWithTimeout(url, {
    headers: BEU_HEADERS,
  });
  const raw: unknown = await response.json().catch(() => ({}));
  const parsed = BeuTokenResponseSchema.safeParse(raw);
  const payload = parsed.success ? parsed.data : {};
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

  const response = await fetchWithTimeout(`${BEU_API_BASE}/result/get-result?${query.toString()}`, {
    headers: BEU_HEADERS,
  });
  const raw: unknown = await response.json().catch(() => ({}));
  const parsed = BeuResultResponseSchema.safeParse(raw);

  if (!parsed.success) {
    throw new Error("Unexpected response format from BEU result service.");
  }

  const payload = parsed.data;
  if (!response.ok || payload.status !== 200 || !payload.data) {
    throw new Error(
      payload.message || "Result not found for this Registration Number and Examination.",
    );
  }

  return payload.data;
}

const REG_NO_STORAGE = {
  fileName: "beu-last-reg-no.txt",
  webKey: "campusos.beu.lastRegNo",
} as const;

export async function readSavedRegNo(ownerKey?: string): Promise<string> {
  return (await readStoredText({ ...REG_NO_STORAGE, ownerKey }))?.trim() ?? "";
}

export function writeSavedRegNo(regNo: string, ownerKey?: string): Promise<void> {
  return writeStoredText({
    ...REG_NO_STORAGE,
    ownerKey,
    value: regNo.trim(),
  });
}

export interface SavedRegistration {
  regNo: string;
  name: string;
  course: string;
}

const SAVED_REGS_STORAGE = {
  fileName: "beu-saved-registrations.json",
  webKey: "campusos.beu.savedRegistrations",
} as const;

function isSavedRegistration(item: unknown): item is SavedRegistration {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.regNo === "string" &&
    candidate.regNo.trim().length > 0 &&
    typeof candidate.name === "string" &&
    typeof candidate.course === "string"
  );
}

export async function readSavedRegistrations(ownerKey?: string): Promise<SavedRegistration[]> {
  return (
    (await readStoredJson({ ...SAVED_REGS_STORAGE, ownerKey }, (parsed) =>
      Array.isArray(parsed) ? parsed.filter(isSavedRegistration) : null,
    )) ?? []
  );
}

export async function upsertSavedRegistration(
  entry: SavedRegistration,
  ownerKey?: string,
): Promise<SavedRegistration[]> {
  const existing = await readSavedRegistrations(ownerKey);
  const next = [entry, ...existing.filter((item) => item.regNo !== entry.regNo)].slice(0, 5);
  await writeStoredJson({
    ...SAVED_REGS_STORAGE,
    ownerKey,
    value: next,
  });
  return next;
}
