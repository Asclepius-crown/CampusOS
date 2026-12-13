import { readStoredJson, writeStoredJson } from "@/utils/storage";

export type AttendanceStatus = "pending" | "present" | "absent";
export type AttendanceRecords = Record<string, Record<string, "present" | "absent">>;

export const SELF_ATTENDANCE_STORAGE = {
  fileName: "self-attendance.json",
  webKey: "campusos.selfAttendance",
} as const;

function parseAttendanceRecords(raw: unknown): AttendanceRecords | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const result: AttendanceRecords = {};
  for (const [dateKey, dayValue] of Object.entries(raw as Record<string, unknown>)) {
    if (!dayValue || typeof dayValue !== "object" || Array.isArray(dayValue)) continue;
    const cleanDay: Record<string, "present" | "absent"> = {};
    for (const [subjectKey, status] of Object.entries(dayValue as Record<string, unknown>)) {
      if (status === "present" || status === "absent") {
        cleanDay[subjectKey] = status;
      }
    }
    result[dateKey] = cleanDay;
  }
  return result;
}

export async function readSelfAttendance(ownerKey?: string): Promise<AttendanceRecords> {
  return (
    (await readStoredJson({ ...SELF_ATTENDANCE_STORAGE, ownerKey }, parseAttendanceRecords)) ?? {}
  );
}

export function saveSelfAttendance(records: AttendanceRecords, ownerKey?: string): Promise<void> {
  return writeStoredJson({
    ...SELF_ATTENDANCE_STORAGE,
    ownerKey,
    value: records,
  });
}
