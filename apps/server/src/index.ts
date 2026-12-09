import { appRouter } from "@CampusOS/api/routers/index";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express from "express";

import { createContext } from "./context";
import { ENV } from "./env.server";
import { auth, db } from "./services";

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        ENV.CORS_ORIGIN,
        ...(ENV.NODE_ENV === "development" ? ["http://localhost:8081"] : []),
      ];
      callback(null, !origin || allowedOrigins.includes(origin));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.all("/api/auth{/*path}", toNodeHandler(auth));

app.use(
  "/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
  }),
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).send("OK");
});

app.get("/health", async (_req, res) => {
  try {
    await db.command({ ping: 1 });
    res.status(200).json({ status: "ok", database: "connected" });
  } catch (error) {
    console.error("MongoDB health check failed:", error);
    res.status(503).json({ status: "unavailable", database: "disconnected" });
  }
});

app.listen(3000, () => {
  console.log("Server is running on http://localhost:3000");
});
