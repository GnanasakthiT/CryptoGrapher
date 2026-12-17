import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { createAuthMiddleware } from "./middleware/AuthMiddleware.js";
import { errorHandler } from "./middleware/ErrorHandler.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createUserNoteRouter } from "./routes/userNoteRoutes.js";
import { AuthService } from "./services/AuthService.js";
import { CryptoService } from "./services/CryptoService.js";
import { UserNoteService } from "./services/UserNoteService.js";

/**
 * Creates and configures the Express application instance.
 */
export function createApp({
  cryptoSecret = env.cryptoSecret,
  clientOrigin = env.clientOrigin,
  userNoteService = null,
  authService = null,
} = {}) {
  const app = express();

  const resolvedNoteService =
    userNoteService ?? new UserNoteService(new CryptoService(cryptoSecret));
  const resolvedAuthService = authService ?? new AuthService(cryptoSecret);
  const requireAuth = createAuthMiddleware(resolvedAuthService);

  app.use(
    cors({
      origin: clientOrigin,
    })
  );
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/auth", createAuthRouter(resolvedAuthService));
  app.use("/api/notes", requireAuth, createUserNoteRouter(resolvedNoteService));

  app.use((_req, res) => {
    res.status(404).json({ message: "API route not found." });
  });

  app.use(errorHandler);

  return app;
}
