import type { Session } from "@CampusOS/auth";
import type { Database } from "@CampusOS/db";

export type Context = {
  session: Session | null;
  db: Database;
};
