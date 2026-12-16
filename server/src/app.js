import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/ErrorHandler.js";
import { createUserNoteRouter } from "./routes/userNoteRoutes.js";
import { CryptoService } from "./services/CryptoService.js";
import { UserNoteService } from "./services/UserNoteService.js";

/**
 * Creates and configures the Express application instance.
 */
export function createApp({
  cryptoSecret = env.cryptoSecret,
  clientOrigin = env.clientOrigin,
  userNoteService = null,
} = {}) {
  const app = express();

  const resolvedService =
    userNoteService ?? new UserNoteService(new CryptoService(cryptoSecret));

  app.use(
    cors({
      origin: clientOrigin,
    })
  );
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/notes", createUserNoteRouter(resolvedService));

  app.use((_req, res) => {
    res.status(404).json({ message: "API route not found." });
  });

  app.use(errorHandler);

  return app;
}
