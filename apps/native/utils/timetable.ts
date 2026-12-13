import type { ClassSession, Weekday } from "@/data/dashboard-data";

export type ClassStatus = "upcoming" | "ongoing" | "completed";

type ClassTimes = Pick<ClassSession, "start" | "end">;

export const WEEKDAYS: readonly Weekday[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

function parseHourMinute(time: string): [number, number] | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return [hours, minutes];
}

function toMinutes(time: string) {
  const parsed = parseHourMinute(time);
  return parsed ? parsed[0] * 60 + parsed[1] : Number.MAX_SAFE_INTEGER;
}

export function formatClassTime(time: string) {
  const parsed = parseHourMinute(time);
  if (!parsed) {
    return { time: time || "--:--", period: "" };
  }
  const [hours, minutes] = parsed;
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

/** Sorts classes chronologically by start time, then end time. */
export function sortClassesByTime<T extends ClassTimes>(classes: readonly T[]): T[] {
  return [...classes].sort(
    (a, b) => toMinutes(a.start) - toMinutes(b.start) || toMinutes(a.end) - toMinutes(b.end),
  );
}

/** Returns only ongoing classes and the immediate next upcoming class for today. */
export function getCurrentAndNextClasses(
  classes: readonly ClassSession[],
  now = new Date(),
): ClassSession[] {
  const sorted = sortClassesByTime(classes);
  const ongoing = sorted.filter((classItem) => getClassStatus(classItem, now) === "ongoing");
  const next = sorted.find((classItem) => getClassStatus(classItem, now) === "upcoming");
  return next ? [...ongoing, next] : ongoing;
}

/** Groups classes in Monday–Sunday order with each day sorted chronologically. */
export function groupClassesByWeekday(
  classes: readonly ClassSession[],
): { weekday: Weekday; label: string; classes: ClassSession[] }[] {
  const byDay = new Map<Weekday, ClassSession[]>();
  for (const classItem of classes) {
    const existing = byDay.get(classItem.weekday);
    if (existing) {
      existing.push(classItem);
    } else {
      byDay.set(classItem.weekday, [classItem]);
    }
  }

  return WEEKDAYS.flatMap((weekday) => {
    const dayClasses = byDay.get(weekday);
    if (!dayClasses || dayClasses.length === 0) return [];
    return [
      {
        weekday,
        label: WEEKDAY_LABELS[weekday],
        classes: sortClassesByTime(dayClasses),
      },
    ];
  });
}
