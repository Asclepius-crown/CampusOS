import { protectedProcedure, publicProcedure, router } from "../index";
import { classroomRouter } from "./classroom";
import { facultyRouter } from "./faculty";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
  privateData: protectedProcedure.query(({ ctx }) => {
    return {
      message: "This is private",
      user: ctx.session.user,
    };
  }),
  classroom: classroomRouter,
  faculty: facultyRouter,
});
export type AppRouter = typeof appRouter;
