import type { ClassSession } from "@/data/dashboard-data";
import { readStoredJson, writeStoredJson } from "@/utils/storage";

const TIMETABLE_STORAGE = {
  fileName: "timetable.json",
  webKey: "campusos.timetable",
} as const;

function isClassSession(value: unknown): value is ClassSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.id === "string" &&
    typeof session.weekday === "string" &&
    typeof session.code === "string" &&
    typeof session.name === "string" &&
    typeof session.faculty === "string" &&
    typeof session.location === "string" &&
    typeof session.start === "string" &&
    typeof session.end === "string"
  );
}

export async function readTimetable(ownerKey?: string): Promise<ClassSession[]> {
  return (
    (await readStoredJson({ ...TIMETABLE_STORAGE, ownerKey }, (parsed) =>
      Array.isArray(parsed) ? parsed.filter(isClassSession) : null,
    )) ?? []
  );
}

export function saveTimetable(classes: ClassSession[], ownerKey?: string): Promise<void> {
  return writeStoredJson({
    ...TIMETABLE_STORAGE,
    ownerKey,
    value: classes,
  });
}
