import mongoose from "mongoose";

import type { DatabaseConfig } from "./config";

export async function createDb(env: DatabaseConfig) {
  await mongoose.connect(env.DATABASE_URL);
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
} from "./models/classroom.model";
