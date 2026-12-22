import { protectedProcedure, publicProcedure, router } from "../index";
import { z } from "zod";

export const facultyRouter = router({
  resolveLoginIdentifier: publicProcedure
    .input(z.object({ identifier: z.string().trim().min(1).max(160) }))
    .query(async ({ ctx, input }) => {
      if (input.identifier.includes("@")) {
        return { email: input.identifier.trim().toLowerCase() };
      }

      const user = await ctx.db.collection("user").findOne(
        {
          facultyId: input.identifier.trim().toUpperCase(),
          role: "faculty",
        },
        { projection: { email: 1 } },
      );

      return { email: typeof user?.email === "string" ? user.email : null };
    }),
  me: protectedProcedure.query(({ ctx }) => {
    const user = ctx.session.user as typeof ctx.session.user & {
      role?: string;
      facultyId?: string;
    };

    if (user.role !== "faculty") {
      throw new Error("FACULTY_ACCESS_DENIED");
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      facultyId: user.facultyId ?? null,
    };
  }),
  forgotPassword: publicProcedure.input(z.object({ identifier: z.string().trim().min(1) })).mutation(() => ({
    status: "not_configured",
  })),
});
