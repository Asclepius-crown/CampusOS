import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import type { ClassroomSubject, SubjectTheme } from "@/components/classroom/subject-card";

export type ClassroomCache = {
  activeSemester?: number;
  subjectsBySemester: Record<string, ClassroomSubject[]>;
  semesterCounts: Record<string, number>;
};

const VALID_THEMES = new Set<SubjectTheme>(["indigo", "green", "amber", "rose"]);
const WEB_STORAGE_PREFIX = "campusos.classroom.cache.";

function getCacheFile(ownerKey: string) {
  const safeKey = ownerKey.replace(/[^a-zA-Z0-9_-]/g, "_") || "default";
  return new File(Paths.document, `classroom-cache-${safeKey}.json`);
}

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

export function parseClassroomCache(raw: string | null): ClassroomCache | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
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
  } catch {
    return null;
  }
}

export async function readClassroomCache(ownerKey: string): Promise<ClassroomCache | null> {
  try {
    if (Platform.OS === "web") {
      if (typeof localStorage === "undefined") return null;
      return parseClassroomCache(localStorage.getItem(`${WEB_STORAGE_PREFIX}${ownerKey}`));
    }
    const file = getCacheFile(ownerKey);
    if (!file.exists) return null;
    return parseClassroomCache(await file.text());
  } catch {
    return null;
  }
}

export async function writeClassroomCache(ownerKey: string, cache: ClassroomCache): Promise<void> {
  try {
    const serialized = JSON.stringify(cache);
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(`${WEB_STORAGE_PREFIX}${ownerKey}`, serialized);
      }
      return;
    }
    const file = getCacheFile(ownerKey);
    if (!file.exists) file.create();
    await file.write(serialized);
  } catch {
    // Ignore local cache write errors so offline subject viewing continues uninterrupted.
  }
}
