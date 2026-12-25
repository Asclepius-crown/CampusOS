import { expo } from "@better-auth/expo";
import type { Database } from "@CampusOS/db";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

import { parseRollNumber } from "./roll-number";

export type AuthConfig = {
  NODE_ENV: "development" | "production" | "test";
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  CORS_ORIGIN: string;
};

export function createAuth(
  env: AuthConfig,
  database: Database,
  desktopOrigins: readonly string[] = [],
) {
  return betterAuth({
    database: mongodbAdapter(database),
    trustedOrigins: [
      env.CORS_ORIGIN,
      ...desktopOrigins,
      "CampusOS://",
      "exp://",
      "http://localhost:8081",
    ],
    emailAndPassword: { enabled: true },
    user: {
      additionalFields: {
        rollNo: {
          type: "string",
          required: false,
          input: true,
        },
        branch: { type: "string", required: false, input: false },
        role: {
          type: "string",
          required: true,
          defaultValue: "student",
          input: true,
        },
        facultyId: {
          type: "string",
          required: false,
          input: true,
        },
        facultyPhone: {
          type: "string",
          required: false,
          input: true,
        },
        officeHours: {
          type: "string",
          required: false,
          input: true,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const data = { ...user };
            const role = typeof data.role === "string" ? data.role : "student";

            if (role === "faculty") {
              const facultyId =
                typeof data.facultyId === "string"
                  ? data.facultyId.trim().toUpperCase()
                  : "";
              if (!/^[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-\d{3}$/.test(facultyId)) {
                throw new APIError("BAD_REQUEST", {
                  message: "Enter a faculty ID like GECB-CSE-042",
                });
              }
              return {
                data: {
                  ...data,
                  role: "faculty",
                  facultyId,
                  rollNo: undefined,
                  branch: undefined,
                },
              };
            }

            const rollNo = typeof data.rollNo === "string" ? parseRollNumber(data.rollNo) : null;
            if (!rollNo) {
              throw new APIError("BAD_REQUEST", {
                message: "Enter a roll number like 23CS10",
              });
            }
            return {
              data: {
                ...user,
                ...rollNo,
                role: "student",
              },
            };
          },
        },
        update: {
          before: async (user) => {
            const data = { ...user };
            if (data.name !== undefined) {
              const name = data.name.trim();
              if (name.length < 2 || name.length > 100) {
                throw new APIError("BAD_REQUEST", {
                  message: "Name must be between 2 and 100 characters",
                });
              }
              data.name = name;
            }
            if (data.facultyPhone !== undefined) {
              if (typeof data.facultyPhone !== "string") {
                throw new APIError("BAD_REQUEST", {
                  message: "Phone number must be text",
                });
              }
              const facultyPhone = data.facultyPhone.trim();
              if (facultyPhone.length > 30) {
                throw new APIError("BAD_REQUEST", {
                  message: "Phone number must be 30 characters or fewer",
                });
              }
              data.facultyPhone = facultyPhone;
            }
            if (data.officeHours !== undefined) {
              if (typeof data.officeHours !== "string") {
                throw new APIError("BAD_REQUEST", {
                  message: "Office hours must be text",
                });
              }
              const officeHours = data.officeHours.trim();
              if (officeHours.length > 120) {
                throw new APIError("BAD_REQUEST", {
                  message: "Office hours must be 120 characters or fewer",
                });
              }
              data.officeHours = officeHours;
            }
            if (data.rollNo !== undefined) {
              const rollNo = typeof data.rollNo === "string" ? parseRollNumber(data.rollNo) : null;
              if (!rollNo) {
                throw new APIError("BAD_REQUEST", {
                  message: "Enter a roll number like 23CS10",
                });
              }
              Object.assign(data, rollNo);
            }
            return { data };
          },
        },
      },
    },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    advanced: {
      defaultCookieAttributes: {
        sameSite: env.NODE_ENV === "production" ? "none" : "lax",
        secure: env.NODE_ENV === "production",
        httpOnly: true,
      },
    },
    plugins: [expo()],
  });
}

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"];
