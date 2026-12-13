import { clearUserScopedStorage } from "@/utils/storage";
import { SELF_ATTENDANCE_STORAGE } from "@/utils/self-attendance-storage";

const USER_SCOPED_FILES = [
  { fileName: "classroom-cache.json", webKey: "campusos.classroom.cache" },
  { fileName: "timetable.json", webKey: "campusos.timetable" },
  SELF_ATTENDANCE_STORAGE,
  { fileName: "notices-saved.json", webKey: "campusos.notices.saved" },
  { fileName: "beu-last-reg-no.txt", webKey: "campusos.beu.lastRegNo" },
  { fileName: "beu-saved-registrations.json", webKey: "campusos.beu.savedRegistrations" },
] as const;

export function clearUserLocalData(ownerKey: string | undefined): Promise<void> {
  if (!ownerKey) return Promise.resolve();
  return clearUserScopedStorage(ownerKey, USER_SCOPED_FILES);
}
