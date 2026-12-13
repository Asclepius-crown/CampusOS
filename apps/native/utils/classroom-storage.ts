import type { ClassroomSubject, SubjectTheme } from "@/components/classroom/subject-card";
import { readStoredJson, writeStoredJson } from "@/utils/storage";

export type ClassroomCache = {
  activeSemester?: number;
  subjectsBySemester: Record<string, ClassroomSubject[]>;
  semesterCounts: Record<string, number>;
};

const VALID_THEMES = new Set<SubjectTheme>(["indigo", "green", "amber", "rose"]);
const CLASSROOM_STORAGE = {
  fileName: "classroom-cache.json",
  webKey: "campusos.classroom.cache",
} as const;

function isClassroomSubject(value: unknown): value is ClassroomSubject {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.semester === "number" &&
    typeof item.code === "string" &&
    typeof item.name === "string" &&
    typeof item.faculty === "string" &&
    typeof item.credits === "number" &&
    typeof item.schedule === "string" &&
    typeof item.room === "string" &&
    typeof item.theme === "string" &&
    VALID_THEMES.has(item.theme as SubjectTheme)
  );
}

export function parseClassroomCacheObject(parsed: unknown): ClassroomCache | null {
  if (!parsed || typeof parsed !== "object") return null;
  const obj = parsed as Record<string, unknown>;

  const subjectsBySemester: Record<string, ClassroomSubject[]> = {};
  if (obj.subjectsBySemester && typeof obj.subjectsBySemester === "object") {
    for (const [sem, list] of Object.entries(obj.subjectsBySemester as Record<string, unknown>)) {
      if (Array.isArray(list)) {
        subjectsBySemester[sem] = list.filter(isClassroomSubject);
      }
    }
  }

  const semesterCounts: Record<string, number> = {};
  if (obj.semesterCounts && typeof obj.semesterCounts === "object") {
    for (const [sem, count] of Object.entries(obj.semesterCounts as Record<string, unknown>)) {
      if (typeof count === "number" && Number.isFinite(count)) {
        semesterCounts[sem] = count;
      }
    }
  }

  const activeSemester =
    typeof obj.activeSemester === "number" && obj.activeSemester >= 1 && obj.activeSemester <= 8
      ? obj.activeSemester
      : undefined;

  return {
    activeSemester,
    subjectsBySemester,
    semesterCounts,
  };
}

export function readClassroomCache(ownerKey: string): Promise<ClassroomCache | null> {
  return readStoredJson({ ...CLASSROOM_STORAGE, ownerKey }, parseClassroomCacheObject);
}

export function writeClassroomCache(ownerKey: string, cache: ClassroomCache): Promise<void> {
  return writeStoredJson({
    ...CLASSROOM_STORAGE,
    ownerKey,
    value: cache,
  });
}
