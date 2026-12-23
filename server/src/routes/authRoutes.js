import { Router } from "express";
import { AuthController } from "../controllers/AuthController.js";
import { createAuthMiddleware } from "../middleware/AuthMiddleware.js";
import { AuthValidator } from "../middleware/AuthValidator.js";

/**
 * Builds the Express router for /api/auth endpoints.
 */
export function createAuthRouter(authService) {
  const router = Router();
  const controller = new AuthController(authService);
  const requireAuth = createAuthMiddleware(authService);

  router.post(
    "/register",
    AuthValidator.validateRegisterPayload,
    controller.register
  );

  router.post(
    "/login",
    AuthValidator.validateLoginPayload,
    controller.login
  );

  router.get("/me", requireAuth, controller.me);

  router.patch(
    "/theme",
    requireAuth,
    AuthValidator.validateThemePayload,
    controller.updateTheme
  );

  router.post("/extend", requireAuth, controller.extendSession);

  router.post(
    "/reset-password",
    AuthValidator.validateResetPasswordPayload,
    controller.resetPassword
  );

  return router;
}
