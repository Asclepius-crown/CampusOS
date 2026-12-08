import type { ClassSession } from "@/data/dashboard-data";

export type ClassStatus = "upcoming" | "ongoing" | "completed";

type ClassTimes = Pick<ClassSession, "start" | "end">;

function toMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatClassTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return {
    time: `${hours % 12 || 12}:${String(minutes).padStart(2, "0")}`,
    period: hours >= 12 ? "PM" : "AM",
  };
}

export function getClassStatus(classItem: ClassTimes, now = new Date()): ClassStatus {
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  if (currentMinutes < toMinutes(classItem.start)) return "upcoming";
  if (currentMinutes < toMinutes(classItem.end)) return "ongoing";
  return "completed";
}
