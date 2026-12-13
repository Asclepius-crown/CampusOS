import assert from "node:assert/strict";
import test from "node:test";

import {
  formatClassTime,
  getCurrentAndNextClasses,
  groupClassesByWeekday,
  sortClassesByTime,
} from "./timetable.ts";

const sampleClasses = [
  {
    id: "mon-11",
    weekday: "monday",
    code: "CS102",
    name: "Algorithms",
    faculty: "Prof. B",
    location: "Room 202",
    start: "11:00",
    end: "12:00",
  },
  {
    id: "mon-09",
    weekday: "monday",
    code: "CS101",
    name: "Data Structures",
    faculty: "Prof. A",
    location: "Room 101",
    start: "09:00",
    end: "10:00",
  },
  {
    id: "mon-10",
    weekday: "monday",
    code: "MA101",
    name: "Linear Algebra",
    faculty: "Prof. C",
    location: "Room 105",
    start: "10:00",
    end: "11:00",
  },
  {
    id: "fri-14",
    weekday: "friday",
    code: "CS103",
    name: "Operating Systems",
    faculty: "Prof. D",
    location: "Lab 1",
    start: "14:00",
    end: "15:00",
  },
];

test("getCurrentAndNextClasses returns ongoing class and immediate next class", () => {
  const monday = sampleClasses.filter((item) => item.weekday === "monday");
  const now = new Date(2026, 11, 10, 10, 15, 0);

  assert.deepEqual(
    getCurrentAndNextClasses(monday, now).map((item) => item.id),
    ["mon-10", "mon-11"],
  );
});

test("getCurrentAndNextClasses returns only next class between sessions and empty after last class", () => {
  const monday = sampleClasses.filter((item) => item.weekday === "monday");

  assert.deepEqual(
    getCurrentAndNextClasses(monday, new Date(2026, 11, 10, 8, 30, 0)).map((item) => item.id),
    ["mon-09"],
  );
  assert.deepEqual(getCurrentAndNextClasses(monday, new Date(2026, 11, 10, 13, 0, 0)), []);
});

test("groupClassesByWeekday orders weekdays Monday-Sunday and sorts classes by time", () => {
  const grouped = groupClassesByWeekday([sampleClasses[3], sampleClasses[0], sampleClasses[1]]);

  assert.deepEqual(
    grouped.map((group) => ({
      weekday: group.weekday,
      ids: group.classes.map((item) => item.id),
    })),
    [
      { weekday: "monday", ids: ["mon-09", "mon-11"] },
      { weekday: "friday", ids: ["fri-14"] },
    ],
  );
});

test("formatClassTime and sortClassesByTime guard against malformed time strings", () => {
  assert.deepEqual(formatClassTime("bad"), { time: "bad", period: "" });
  assert.deepEqual(formatClassTime("25:99"), { time: "25:99", period: "" });
  assert.deepEqual(formatClassTime("09:05"), { time: "9:05", period: "AM" });
  assert.deepEqual(formatClassTime("14:30"), { time: "2:30", period: "PM" });

  const sorted = sortClassesByTime([
    { ...sampleClasses[0], id: "invalid", start: "unknown", end: "12:00" },
    sampleClasses[1],
  ]);
  assert.deepEqual(
    sorted.map((item) => item.id),
    ["mon-09", "invalid"],
  );
});
