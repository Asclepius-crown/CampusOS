import { setServers } from "node:dns";

import mongoose from "mongoose";

import type { DatabaseConfig } from "./config";

const DNS_ERRORS = new Set(["ECONNREFUSED", "ETIMEOUT", "ENOTFOUND", "EAI_AGAIN"]);

export async function createDb(env: DatabaseConfig) {
  try {
    await mongoose.connect(env.DATABASE_URL);
  } catch (error) {
    // c-ares queries only the first OS resolver; a dead IPv6 DNS entry kills every lookup.
    if (!DNS_ERRORS.has((error as { code?: string }).code ?? "")) throw error;
    setServers(["1.1.1.1", "8.8.8.8"]);
    await mongoose.connect(env.DATABASE_URL);
  }
  const db = mongoose.connection.getClient().db();
  await db.command({ ping: 1 });
  return db;
}

export type Database = Awaited<ReturnType<typeof createDb>>;
export {
  ClassroomNotification,
  ClassroomSubject,
  ClassroomWorkspace,
  SUBJECT_THEMES,
  type ClassroomNotificationDoc,
  type ClassroomSubjectDoc,
  type SubjectTheme,
} from "./models/classroom.model.ts";
