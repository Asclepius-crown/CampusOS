import type { ClassSession, Weekday } from "@/data/dashboard-data";

type OcrTextItem = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  words?: { text: string; x: number; width: number }[];
};

const weekdayAliases: Record<string, Weekday> = {
  mon: "monday",
  monday: "monday",
  tue: "tuesday",
  tues: "tuesday",
  tuesday: "tuesday",
  wed: "wednesday",
  wednesday: "wednesday",
  thu: "thursday",
  thur: "thursday",
  thurs: "thursday",
  thursday: "thursday",
  fri: "friday",
  friday: "friday",
  sat: "saturday",
  saturday: "saturday",
  sun: "sunday",
  sunday: "sunday",
};

function findWeekday(value: string) {
  return weekdayAliases[
    value
      .trim()
      .toLowerCase()
      .replace(/[.:,]+$/, "")
  ];
}

function parseTime(value: string) {
  const match = value.match(
    /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*(?:-|–|—|to)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i,
  );
  if (!match) return null;

  const toMinutes = (hourText: string, minuteText: string | undefined, period?: string) => {
    let hours = Number(hourText);
    const minutes = Number(minuteText ?? 0);
    if (hours > 23 || minutes > 59) return null;
    if (period) {
      if (hours < 1 || hours > 12) return null;
      hours = (hours % 12) + (period.toLowerCase() === "pm" ? 12 : 0);
    }
    return hours * 60 + minutes;
  };

  const start = toMinutes(match[1]!, match[2], match[3] ?? match[6]);
  const end = toMinutes(match[4]!, match[5], match[6]);
  if (start === null || end === null || end <= start) return null;

  const format = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return { start: format(start), end: format(end) };
}

function cellsFromTableLine(line: string) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function cleanCell(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isSeparatorRow(cells: string[]) {
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function makeClass(
  weekday: Weekday,
  time: { start: string; end: string },
  subject: string,
  code = "",
  faculty = "",
  location = "",
): ClassSession | null {
  const cleanedSubject = cleanCell(subject);
  if (!cleanedSubject || /^(?:[-–—]+|free|break|no class|lunch|n\/a)$/i.test(cleanedSubject)) {
    return null;
  }

  const uppercaseCode = /^[A-Z0-9][A-Z0-9 -]*(?:\s*\([A-Z0-9-]+\))?$/.test(cleanedSubject)
    ? cleanedSubject.replace(/\s*\([^)]*\)$/, "")
    : undefined;
  const extractedCode =
    cleanedSubject.match(/\b[A-Z]{2,5}[- ]?\d{2,4}[A-Z]?\b/i)?.[0] ?? uppercaseCode;
  const normalizedCode = cleanCell(code) || extractedCode || "CLASS";
  const name =
    cleanCell(
      !code && extractedCode
        ? cleanedSubject.replace(extractedCode, "").replace(/\s*\([^)]*\)\s*$/, "")
        : cleanedSubject,
    ) || normalizedCode;
  const id = `${weekday}-${time.start}-${time.end}-${normalizedCode}-${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return {
    id,
    weekday,
    code: normalizedCode,
    name,
    faculty: cleanCell(faculty) || "—",
    location: cleanCell(location) || "—",
    start: time.start,
    end: time.end,
  };
}

function parseWeekdayColumns(rows: string[][]) {
  const classes: ClassSession[] = [];
  const headerIndex = rows.findIndex((row) => row.some((cell) => findWeekday(cell)));
  if (headerIndex < 0) return classes;

  const headers = rows[headerIndex]!.map(findWeekday);
  for (const row of rows.slice(headerIndex + 1)) {
    if (isSeparatorRow(row)) continue;
    const time = row.map(parseTime).find(Boolean);
    if (!time) continue;

    for (const [index, weekday] of headers.entries()) {
      if (!weekday) continue;
      const session = makeClass(weekday, time, row[index] ?? "");
      if (session) classes.push(session);
    }
  }
  return classes;
}

function parseClassRows(rows: string[][]) {
  const classes: ClassSession[] = [];
  const headerIndex = rows.findIndex((row) => row.some((cell) => /\bday\b/i.test(cell)));
  if (headerIndex < 0) return classes;

  const headers = rows[headerIndex]!.map((cell) => cell.toLowerCase());
  const dayIndex = headers.findIndex((cell) => /\bday\b/.test(cell));
  const timeIndex = headers.findIndex((cell) => /\btime|slot|period\b/.test(cell));
  const subjectIndex = headers.findIndex((cell) => /\bsubject|course|class|paper\b/.test(cell));
  const codeIndex = headers.findIndex((cell) => /\bcode\b/.test(cell));
  const facultyIndex = headers.findIndex((cell) => /\bfaculty|teacher|instructor\b/.test(cell));
  const locationIndex = headers.findIndex((cell) => /\broom|location|venue\b/.test(cell));
  if (dayIndex < 0 || timeIndex < 0 || subjectIndex < 0) return classes;

  for (const row of rows.slice(headerIndex + 1)) {
    if (isSeparatorRow(row)) continue;
    const weekday = findWeekday(row[dayIndex] ?? "");
    const time = parseTime(row[timeIndex] ?? "");
    if (!weekday || !time) continue;
    const session = makeClass(
      weekday,
      time,
      row[subjectIndex] ?? "",
      row[codeIndex] ?? "",
      row[facultyIndex] ?? "",
      row[locationIndex] ?? "",
    );
    if (session) classes.push(session);
  }
  return classes;
}

function subjectNamesFromItems(items: OcrTextItem[]) {
  const names = new Map<string, string>();
  const heading = items.find((item) => /subjectwise faculty details/i.test(item.text));
  if (!heading) return names;

  const details = items.filter((item) => item.y > heading.y + heading.height);
  for (const codeItem of details) {
    const code = cleanCell(codeItem.text)
      .replace(/\s*\([^)]*\)\s*$/, "")
      .replace(/\s*-\s*/g, "-")
      .toUpperCase();
    if (!/^[A-Z][A-Z0-9]*(?:[ -][A-Z0-9]+)?$/.test(code)) continue;

    const nameItem = details
      .filter(
        (item) =>
          item.x > codeItem.x &&
          Math.abs(item.y + item.height / 2 - (codeItem.y + codeItem.height / 2)) <=
            Math.max(4, codeItem.height * 0.6),
      )
      .sort((a, b) => a.x - b.x)[0];
    if (nameItem) names.set(code.replace(/-/g, " "), cleanCell(nameItem.text));
  }
  return names;
}

function getTimeRanges(item: OcrTextItem) {
  const ranges: { time: { start: string; end: string }; x: number }[] = [];
  const source = item.words?.length ? item.words.map((word) => word.text).join(" ") : item.text;
  const words: { start: number; end: number; x: number; width: number }[] = [];
  let offset = 0;
  for (const word of item.words ?? []) {
    words.push({ start: offset, end: offset + word.text.length, x: word.x, width: word.width });
    offset += word.text.length + 1;
  }

  const pattern = /\b\d{1,2}\s*(?:am|pm)\s*[-–—]\s*\d{1,2}\s*(?:am|pm)\b/gi;
  for (const match of source.matchAll(pattern)) {
    const time = parseTime(match[0]);
    if (!time || match.index === undefined) continue;

    const first = words.find((word) => word.end > match.index);
    let last: (typeof words)[number] | undefined;
    for (const word of words) {
      if (word.start < match.index + match[0].length) last = word;
    }
    const x =
      first && last
        ? (first.x + last.x + last.width) / 2
        : item.x + ((match.index + match[0].length / 2) / source.length) * item.width;
    ranges.push({ time, x });
  }
  return ranges;
}

function parseCoordinateTimetable(items: OcrTextItem[]): ClassSession[] {
  const dayIndexes = items
    .map((item, index) => ({ weekday: findWeekday(item.text), item, index }))
    .filter((entry): entry is { weekday: Weekday; item: OcrTextItem; index: number } =>
      Boolean(entry.weekday),
    );
  if (dayIndexes.length === 0) return [];

  const timeSlots = items
    .filter(
      (item) =>
        item.y + item.height / 2 <
        Math.min(...dayIndexes.map(({ item: dayItem }) => dayItem.y + dayItem.height / 2)),
    )
    .flatMap(getTimeRanges)
    .sort((a, b) => a.x - b.x)
    .filter(
      (slot, index, slots) =>
        slots.findIndex((other) => other.time.start === slot.time.start) === index,
    );
  if (timeSlots.length < 2) return [];

  const classes: ClassSession[] = [];
  for (const { weekday, item: dayItem } of dayIndexes) {
    const rowY = dayItem.y + dayItem.height / 2;
    const nearestDayRow = Math.min(
      ...dayIndexes
        .filter((entry) => entry.item !== dayItem)
        .map(({ item }) => Math.abs(item.y + item.height / 2 - rowY)),
      Number.POSITIVE_INFINITY,
    );
    const tolerance = Math.max(4, Math.min(dayItem.height * 0.8, nearestDayRow * 0.45));
    for (const item of items) {
      if (item === dayItem || Math.abs(item.y + item.height / 2 - rowY) > tolerance) continue;
      const subject = cleanCell(item.text);
      if (!subject || /^[A-Z]$/i.test(subject) || findWeekday(subject)) continue;

      const centerX = item.x + item.width / 2;
      let slotIndex = timeSlots.reduce(
        (closest, slot, index) =>
          Math.abs(slot.x - centerX) < Math.abs(timeSlots[closest]!.x - centerX) ? index : closest,
        0,
      );
      let endIndex = slotIndex;
      for (let index = 0; index < timeSlots.length - 1; index += 1) {
        const midpoint = (timeSlots[index]!.x + timeSlots[index + 1]!.x) / 2;
        if (
          Math.abs(centerX - midpoint) <=
          Math.min(24, (timeSlots[index + 1]!.x - timeSlots[index]!.x) * 0.3)
        ) {
          slotIndex = index;
          endIndex = index + 1;
          break;
        }
      }

      const session = makeClass(
        weekday,
        {
          start: timeSlots[slotIndex]!.time.start,
          end: timeSlots[endIndex]!.time.end,
        },
        subject,
      );
      if (session) classes.push(session);
    }
  }
  return classes;
}

export function parseTimetable(text: string, textItems: OcrTextItem[] = []): ClassSession[] {
  const coordinateClasses = parseCoordinateTimetable(textItems);
  if (coordinateClasses.length > 0) {
    const subjectNames = subjectNamesFromItems(textItems);
    return coordinateClasses.map((classItem) => ({
      ...classItem,
      name: subjectNames.get(classItem.code.toUpperCase().replace(/-/g, " ")) ?? classItem.name,
    }));
  }

  const tables = text
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .split(/\r?\n/)
        .filter((line) => line.includes("|"))
        .map(cellsFromTableLine),
    )
    .filter((rows) => rows.length > 1);

  const classes = tables.flatMap((rows) => {
    const gridClasses = parseWeekdayColumns(rows);
    return gridClasses.length > 0 ? gridClasses : parseClassRows(rows);
  });

  const seen = new Set<string>();
  return classes.filter((session) => {
    if (seen.has(session.id)) return false;
    seen.add(session.id);
    return true;
  });
}
