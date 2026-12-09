import mongoose, { type InferSchemaType } from "mongoose";

const { Schema, model, models } = mongoose;

export const SUBJECT_THEMES = ["indigo", "green", "amber", "rose"] as const;
export type SubjectTheme = (typeof SUBJECT_THEMES)[number];

const classroomSubjectSchema = new Schema(
  {
    ownerKey: { type: String, required: true, index: true },
    semester: { type: Number, required: true, min: 1, max: 8, index: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    faculty: { type: String, trim: true, default: "" },
    credits: { type: Number, min: 1, max: 12, default: 3 },
    schedule: { type: String, trim: true, default: "" },
    room: { type: String, trim: true, default: "" },
    theme: { type: String, enum: SUBJECT_THEMES, default: "indigo" },
  },
  {
    collection: "classroom_subjects",
    timestamps: true,
  },
);
classroomSubjectSchema.index({ ownerKey: 1, semester: 1, code: 1 });

const classroomNotificationSchema = new Schema(
  {
    ownerKey: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    read: { type: Boolean, required: true, default: false },
  },
  {
    collection: "classroom_notifications",
    timestamps: true,
  },
);
classroomNotificationSchema.index({ ownerKey: 1, createdAt: -1 });

const classroomWorkspaceSchema = new Schema(
  {
    ownerKey: { type: String, required: true, unique: true },
    activeSemester: { type: Number, required: true, min: 1, max: 8, default: 7 },
    seeded: { type: Boolean, required: true, default: true },
  },
  {
    collection: "classroom_workspaces",
    timestamps: true,
  },
);

export type ClassroomSubjectDoc = InferSchemaType<typeof classroomSubjectSchema>;
export type ClassroomNotificationDoc = InferSchemaType<typeof classroomNotificationSchema>;

export const ClassroomSubject =
  (models.ClassroomSubject as mongoose.Model<ClassroomSubjectDoc>) ||
  model<ClassroomSubjectDoc>("ClassroomSubject", classroomSubjectSchema);

export const ClassroomNotification =
  (models.ClassroomNotification as mongoose.Model<ClassroomNotificationDoc>) ||
  model<ClassroomNotificationDoc>("ClassroomNotification", classroomNotificationSchema);

export const ClassroomWorkspace =
  (models.ClassroomWorkspace as mongoose.Model<{
    ownerKey: string;
    activeSemester: number;
    seeded: boolean;
  }>) ||
  model("ClassroomWorkspace", classroomWorkspaceSchema);
