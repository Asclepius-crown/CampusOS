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
          required: true,
          input: true,
        },
        branch: { type: "string", required: true, input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const rollNo = typeof user.rollNo === "string" ? parseRollNumber(user.rollNo) : null;
            if (!rollNo) {
              throw new APIError("BAD_REQUEST", {
                message: "Enter a roll number like 23CS10",
              });
            }
            return { data: { ...user, ...rollNo } };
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
