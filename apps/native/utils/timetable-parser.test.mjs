import assert from "node:assert/strict";
import test from "node:test";

import { parseTimetable } from "./timetable-parser.ts";

test("parses classes from weekday-column timetable tables", () => {
  const classes = parseTimetable(`| Time | Monday | Tuesday |
| --- | --- | --- |
| 9:00 AM - 10:00 AM | CS101 Programming | — |
| 10:00 AM - 11:00 AM | — | MA102 Mathematics |`);

  assert.deepEqual(
    classes.map(({ weekday, code, start, end }) => ({ weekday, code, start, end })),
    [
      { weekday: "monday", code: "CS101", start: "09:00", end: "10:00" },
      { weekday: "tuesday", code: "MA102", start: "10:00", end: "11:00" },
    ],
  );
});

test("parses OCR cell positions and course names from timetable details", () => {
  const centers = [66, 122, 174, 222, 267, 315, 400];
  const ranges = [
    "10 AM - 11 AM",
    "11 AM - 12 PM",
    "12 PM - 1 PM",
    "1 PM - 2 PM",
    "2 PM - 3 PM",
    "3 PM - 4 PM",
    "4 PM - 5 PM",
  ];
  const items = [
    {
      text: ranges.join(" "),
      x: 0,
      y: 60,
      width: 420,
      height: 10,
      words: ranges.map((text, index) => ({
        text,
        x: centers[index] - 20,
        width: 40,
      })),
    },
    ...[
      [
        "Mon",
        [
          ["CS", 66],
          ["BE", 124],
          ["IP", 175],
          ["PROJECT-I", 293],
          ["GC (RK)", 401],
        ],
      ],
      [
        "Tue",
        [
          ["SSIC", 67],
          ["CS", 124],
          ["DS", 175],
          ["PROJECT-I", 293],
          ["GC (CS)", 401],
        ],
      ],
      ["Wed", [["GC (SP)", 401]]],
      ["Sat", [["LIBRARY", 376.6]]],
    ].flatMap(([day, subjects], rowIndex) => {
      const y = 76 + rowIndex * 12;
      return [
        { text: day, x: 16, y, width: 18, height: 9 },
        ...subjects.map(([text, x]) => ({ text, x: x - 15, y, width: 30, height: 9 })),
      ];
    }),
    { text: "Subjectwise Faculty Details", x: 180, y: 150, width: 110, height: 10 },
    { text: "IP", x: 50, y: 170, width: 15, height: 9 },
    { text: "Induction Program", x: 97, y: 170, width: 45, height: 9 },
    { text: "GC", x: 50, y: 180, width: 15, height: 9 },
    { text: "GATE Classes", x: 97, y: 180, width: 40, height: 9 },
  ];

  const classes = parseTimetable("", items);
  assert.deepEqual(
    classes.slice(0, 5).map(({ weekday, code, start, end }) => [weekday, code, start, end]),
    [
      ["monday", "CS", "10:00", "11:00"],
      ["monday", "BE", "11:00", "12:00"],
      ["monday", "IP", "12:00", "13:00"],
      ["monday", "PROJECT-I", "14:00", "16:00"],
      ["monday", "GC", "16:00", "17:00"],
    ],
  );
  const library = classes.find(({ code }) => code === "LIBRARY");
  assert.deepEqual(library && [library.weekday, library.start, library.end], [
    "saturday",
    "15:00",
    "17:00",
  ]);
  const gateClass = classes.find(({ weekday, code }) => weekday === "wednesday" && code === "GC");
  assert.equal(gateClass?.name, "GATE Classes");
  const induction = classes.find(({ code }) => code === "IP");
  assert.equal(induction?.name, "Induction Program");
});

test("parses OCR rows when time headers follow weekday items and text is slightly skewed", () => {
  const classes = parseTimetable("", [
    { text: "Mon", x: 10, y: 40, width: 18, height: 9 },
    { text: "CS", x: 55, y: 44.5, width: 30, height: 9 },
    {
      text: "10 AM - 11 AM 11 AM - 12 PM",
      x: 0,
      y: 10,
      width: 150,
      height: 10,
      words: [
        { text: "10 AM - 11 AM", x: 50, width: 40 },
        { text: "11 AM - 12 PM", x: 100, width: 40 },
      ],
    },
  ]);

  assert.deepEqual(
    classes.map(({ weekday, code, start, end }) => [weekday, code, start, end]),
    [["monday", "CS", "10:00", "11:00"]],
  );
});
