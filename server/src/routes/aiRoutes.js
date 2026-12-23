import { Router } from "express";
import { AiController } from "../controllers/AiController.js";

/**
 * Builds the Express router for /api/ai endpoints (all protected by requireAuth).
 */
export function createAiRouter(offlineAiService) {
  const router = Router();
  const controller = new AiController(offlineAiService);

  router.get("/metadata", controller.getMetadata);
  router.post("/ask", controller.ask);

  return router;
}
