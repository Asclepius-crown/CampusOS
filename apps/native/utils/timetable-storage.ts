import { File, Paths } from "expo-file-system";

import type { ClassSession } from "@/data/dashboard-data";

const timetableFile = new File(Paths.document, "timetable.json");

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

export async function readTimetable(): Promise<ClassSession[]> {
  if (!timetableFile.exists) return [];

  const value: unknown = JSON.parse(await timetableFile.text());
  if (!Array.isArray(value) || !value.every(isClassSession)) {
    throw new Error("Saved timetable data is invalid. Upload the timetable again.");
  }
  return value;
}

export async function saveTimetable(classes: ClassSession[]) {
  if (!timetableFile.exists) timetableFile.create();
  await timetableFile.write(JSON.stringify(classes));
}
