import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TRPCError } from "@trpc/server";

import { classroomRouter } from "./classroom.ts";

const caller = classroomRouter.createCaller({
  session: null,
  db: {} as never,
});

async function assertUnauthorized(operation: Promise<unknown>) {
  await assert.rejects(operation, (error: unknown) => {
    assert.ok(error instanceof TRPCError);
    assert.equal(error.code, "UNAUTHORIZED");
    return true;
  });
}

describe("classroom authorization", () => {
  it("rejects listing without a session", async () => {
    await assertUnauthorized(caller.list());
  });

  it("rejects changing the active semester without a session", async () => {
    await assertUnauthorized(caller.setActiveSemester({ semester: 7 }));
  });

  it("rejects creating a subject without a session", async () => {
    await assertUnauthorized(
      caller.createSubject({ semester: 7, code: "CS-701", name: "Algorithms" }),
    );
  });

  it("rejects deleting a subject without a session", async () => {
    await assertUnauthorized(caller.deleteSubject({ id: "507f1f77bcf86cd799439011" }));
  });

  it("rejects marking notifications read without a session", async () => {
    await assertUnauthorized(caller.markNotificationsRead());
  });
});
