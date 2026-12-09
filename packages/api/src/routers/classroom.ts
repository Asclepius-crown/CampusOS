import {
  ClassroomNotification,
  ClassroomSubject,
  ClassroomWorkspace,
  SUBJECT_THEMES,
} from "@CampusOS/db";
import { TRPCError } from "@trpc/server";
import mongoose from "mongoose";
import { z } from "zod";

import { publicProcedure, router } from "../index";

const INITIAL_SUBJECTS = [
  {
    semester: 7,
    code: "CS-701",
    name: "Compiler Design",
    faculty: "Prof. R. K. Verma",
    credits: 4,
    schedule: "Mon, Wed · 10:00 AM",
    room: "Room 304",
    theme: "indigo" as const,
  },
  {
    semester: 7,
    code: "CS-703",
    name: "Machine Learning",
    faculty: "Dr. Anjali Singh",
    credits: 4,
    schedule: "Tue, Thu · 11:30 AM",
    room: "AI Lab 2",
    theme: "green" as const,
  },
  {
    semester: 7,
    code: "CS-702",
    name: "Distributed Systems",
    faculty: "Prof. Siddharth Rao",
    credits: 3,
    schedule: "Mon, Fri · 02:00 PM",
    room: "Room 210",
    theme: "amber" as const,
  },
  {
    semester: 7,
    code: "CS-704",
    name: "Software Engineering",
    faculty: "Dr. Meera Nair",
    credits: 3,
    schedule: "Wed, Fri · 03:30 PM",
    room: "Seminar Hall B",
    theme: "rose" as const,
  },
];

const INITIAL_NOTIFICATIONS = [
  { title: "Machine Learning assignment is due tomorrow", read: false },
  { title: "Compiler Design lab moved to Room 304", read: false },
];

async function ensureWorkspace(ownerKey: string) {
  let workspace = await ClassroomWorkspace.findOne({ ownerKey }).lean();

  if (!workspace) {
    try {
      workspace = await ClassroomWorkspace.findOneAndUpdate(
        { ownerKey },
        { $setOnInsert: { ownerKey, activeSemester: 7, seeded: false } },
        { upsert: true, new: true },
      ).lean();
    } catch {
      workspace = await ClassroomWorkspace.findOne({ ownerKey }).lean();
    }
  }

  if (workspace && !workspace.seeded) {
    const claimed = await ClassroomWorkspace.findOneAndUpdate(
      { ownerKey, seeded: false },
      { $set: { seeded: true } },
      { new: true },
    ).lean();

    if (claimed) {
      await Promise.all([
        ClassroomSubject.insertMany(
          INITIAL_SUBJECTS.map((subject) => ({ ...subject, ownerKey })),
        ),
        ClassroomNotification.insertMany(
          INITIAL_NOTIFICATIONS.map((item) => ({ ...item, ownerKey })),
        ),
      ]);
      return claimed;
    }
  }

  return workspace ?? { ownerKey, activeSemester: 7, seeded: true };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const classroomRouter = router({
  list: publicProcedure
    .input(
      z
        .object({
          semester: z.number().int().min(1).max(8).optional(),
          search: z.string().trim().optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const ownerKey = ctx.session?.user?.id ?? "default";
      const workspace = await ensureWorkspace(ownerKey);
      const activeSemester = input?.semester ?? workspace.activeSemester;

      const subjectFilter: Record<string, unknown> = {
        ownerKey,
        semester: activeSemester,
      };

      const search = input?.search?.trim();
      if (search) {
        const pattern = new RegExp(escapeRegex(search), "i");
        subjectFilter.$or = [{ name: pattern }, { code: pattern }];
      }

      const [semesterCounts, subjectDocs, notificationDocs] = await Promise.all([
        ClassroomSubject.aggregate<{ _id: number; count: number }>([
          { $match: { ownerKey } },
          { $group: { _id: "$semester", count: { $sum: 1 } } },
        ]),
        ClassroomSubject.find(subjectFilter).sort({ createdAt: 1 }).lean(),
        ClassroomNotification.find({ ownerKey }).sort({ createdAt: -1 }).limit(20).lean(),
      ]);

      const countMap = new Map<number, number>(
        semesterCounts.map((entry) => [entry._id, entry.count]),
      );

      const semesters = Array.from({ length: 8 }, (_, index) => {
        const number = index + 1;
        return {
          semester: number,
          label: `Semester ${number}`,
          count: countMap.get(number) ?? 0,
        };
      });

      const subjects = subjectDocs.map((doc) => ({
        id: String(doc._id),
        semester: doc.semester,
        code: doc.code,
        name: doc.name,
        faculty: doc.faculty,
        credits: doc.credits,
        schedule: doc.schedule,
        room: doc.room,
        theme: doc.theme,
      }));

      const notifications = notificationDocs.map((doc) => ({
        id: String(doc._id),
        title: doc.title,
        read: doc.read,
        createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : "",
      }));

      return {
        activeSemester,
        semesters,
        subjects,
        notifications,
        unreadCount: notifications.filter((item) => !item.read).length,
      };
    }),

  setActiveSemester: publicProcedure
    .input(z.object({ semester: z.number().int().min(1).max(8) }))
    .mutation(async ({ ctx, input }) => {
      const ownerKey = ctx.session?.user?.id ?? "default";
      await ensureWorkspace(ownerKey);
      await ClassroomWorkspace.updateOne(
        { ownerKey },
        { $set: { activeSemester: input.semester } },
      );
      return { activeSemester: input.semester };
    }),

  createSubject: publicProcedure
    .input(
      z.object({
        semester: z.number().int().min(1).max(8),
        code: z.string().trim().min(1).max(24),
        name: z.string().trim().min(1).max(120),
        faculty: z.string().trim().max(120).optional().default(""),
        credits: z.number().int().min(1).max(12).optional().default(3),
        schedule: z.string().trim().max(120).optional().default(""),
        room: z.string().trim().max(80).optional().default(""),
        theme: z.enum(SUBJECT_THEMES).optional().default("indigo"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const ownerKey = ctx.session?.user?.id ?? "default";
      await ensureWorkspace(ownerKey);

      const normalizedCode = input.code.toUpperCase();
      const created = await ClassroomSubject.create({
        ownerKey,
        semester: input.semester,
        code: normalizedCode,
        name: input.name,
        faculty: input.faculty,
        credits: input.credits,
        schedule: input.schedule,
        room: input.room,
        theme: input.theme,
      });

      await ClassroomNotification.create({
        ownerKey,
        title: `Added ${input.name} (${normalizedCode}) to Semester ${input.semester}`,
        read: false,
      });

      return {
        id: String(created._id),
        semester: created.semester,
        code: created.code,
        name: created.name,
        faculty: created.faculty,
        credits: created.credits,
        schedule: created.schedule,
        room: created.room,
        theme: created.theme,
      };
    }),

  deleteSubject: publicProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      if (!mongoose.Types.ObjectId.isValid(input.id)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid subject ID" });
      }
      const ownerKey = ctx.session?.user?.id ?? "default";
      const deleted = await ClassroomSubject.findOneAndDelete({
        _id: input.id,
        ownerKey,
      }).lean();

      if (!deleted) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Subject not found" });
      }
      return { id: input.id };
    }),

  markNotificationsRead: publicProcedure.mutation(async ({ ctx }) => {
    const ownerKey = ctx.session?.user?.id ?? "default";
    await ClassroomNotification.updateMany(
      { ownerKey, read: false },
      { $set: { read: true } },
    );
    return { ok: true };
  }),
});
