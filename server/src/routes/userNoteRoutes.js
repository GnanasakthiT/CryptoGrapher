import { Router } from "express";
import { UserNoteController } from "../controllers/UserNoteController.js";
import { NoteValidator } from "../middleware/NoteValidator.js";

/**
 * Builds the Express router for /api/notes CRUD and decrypt routes.
 */
export function createUserNoteRouter(userNoteService) {
  const router = Router();
  const controller = new UserNoteController(userNoteService);

  router.get("/", controller.list);

  router.post(
    "/",
    NoteValidator.validateNotePayload,
    controller.create
  );

  router.put(
    "/:slNo",
    NoteValidator.validateSlNoParam,
    NoteValidator.validateNotePayload,
    controller.update
  );

  router.delete(
    "/:slNo",
    NoteValidator.validateSlNoParam,
    controller.remove
  );

  router.post(
    "/:slNo/decrypt",
    NoteValidator.validateSlNoParam,
    controller.decrypt
  );

  return router;
}
