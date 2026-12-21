import {
  NOTES_MAX_LENGTH,
  TAG_MAX_LENGTH,
} from "../models/UserNoteModel.js";
import { CryptoService } from "../services/CryptoService.js";
import { AppError } from "../utils/AppError.js";

/**
 * Middle-layer Express request validator for USER_NOTES endpoints.
 */
export class NoteValidator {
  /**
   * Validates the :slNo route parameter as a positive integer.
   */
  static validateSlNoParam(req, _res, next) {
    const raw = req.params.slNo;
    if (!/^\d+$/.test(String(raw))) {
      return next(
        new AppError(400, "Invalid SlNo parameter. Must be a positive integer.")
      );
    }

    const parsed = Number(raw);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      return next(
        new AppError(400, "Invalid SlNo parameter. Must be >= 1.")
      );
    }

    req.slNo = parsed;
    return next();
  }

  /**
   * Validates Tag and Notes fields in the request body on create/update.
   */
  static validateNotePayload(req, _res, next) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return next(new AppError(400, "Request body must be a JSON object."));
    }

    const errors = {};
    const { Tag, Notes } = req.body;

    if (typeof Tag !== "string") {
      errors.Tag = "Tag is required and must be a string.";
    } else {
      const trimmedTag = Tag.trim();
      if (trimmedTag.length === 0) {
        errors.Tag = "Tag cannot be empty or whitespace only.";
      } else if (trimmedTag.length > TAG_MAX_LENGTH) {
        errors.Tag = `Tag cannot exceed ${TAG_MAX_LENGTH} characters.`;
      } else {
        req.body.Tag = trimmedTag;
      }
    }

    if (Notes === undefined || Notes === null) {
      req.body.Notes = null;
    } else if (typeof Notes !== "string") {
      errors.Notes = "Notes must be a string or null.";
    } else {
      const trimmedNotes = Notes.trim();
      if (trimmedNotes.length === 0) {
        req.body.Notes = null;
      } else if (trimmedNotes.length > NOTES_MAX_LENGTH) {
        errors.Notes = `Notes cannot exceed ${NOTES_MAX_LENGTH} characters.`;
      } else {
        const estimatedEncryptedLen =
          CryptoService.estimateEncryptedLength(trimmedNotes);
        if (estimatedEncryptedLen > NOTES_MAX_LENGTH) {
          errors.Notes = `Notes is too long once encrypted (${estimatedEncryptedLen}/${NOTES_MAX_LENGTH} chars). Please shorten the note.`;
        } else {
          req.body.Notes = trimmedNotes;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return next(
        new AppError(400, Object.values(errors)[0], { fields: errors })
      );
    }

    return next();
  }
}
