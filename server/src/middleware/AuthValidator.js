import {
  ALLOWED_THEMES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USER_ID_MAX_LENGTH,
} from "../models/CredentialModel.js";
import { AppError } from "../utils/AppError.js";

/**
 * Middle-layer Express request validator for user registration and login.
 */
export class AuthValidator {
  static validateRegisterPayload(req, _res, next) {
    return AuthValidator.validatePayload(req, next, {
      enforceMinPassword: true,
    });
  }

  static validateLoginPayload(req, _res, next) {
    return AuthValidator.validatePayload(req, next, {
      enforceMinPassword: false,
    });
  }

  static validateThemePayload(req, _res, next) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return next(new AppError(400, "Request body must be a JSON object."));
    }

    const { Theme } = req.body;
    if (typeof Theme !== "string" || !ALLOWED_THEMES.includes(Theme)) {
      return next(
        new AppError(
          400,
          `Theme must be one of: ${ALLOWED_THEMES.join(", ")}.`,
          { field: "Theme" }
        )
      );
    }

    return next();
  }

  static validateResetPasswordPayload(req, _res, next) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return next(new AppError(400, "Request body must be a JSON object."));
    }

    const errors = {};
    const { UserID, OldPassword, NewPassword } = req.body;

    if (typeof UserID !== "string") {
      errors.UserID = "UserID is required and must be a string.";
    } else {
      const trimmedUserId = UserID.trim();
      if (trimmedUserId.length === 0) {
        errors.UserID = "UserID cannot be empty or whitespace only.";
      } else if (trimmedUserId.length > USER_ID_MAX_LENGTH) {
        errors.UserID = `UserID cannot exceed ${USER_ID_MAX_LENGTH} characters.`;
      } else {
        req.body.UserID = trimmedUserId;
      }
    }

    if (typeof OldPassword !== "string" || OldPassword.trim().length === 0) {
      errors.OldPassword = "Old password is required and cannot be empty.";
    } else if (OldPassword.length > PASSWORD_MAX_LENGTH) {
      errors.OldPassword = `Old password cannot exceed ${PASSWORD_MAX_LENGTH} characters.`;
    }

    if (typeof NewPassword !== "string" || NewPassword.trim().length === 0) {
      errors.NewPassword = "New password is required and cannot be empty.";
    } else if (NewPassword.length < PASSWORD_MIN_LENGTH) {
      errors.NewPassword = `New password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
    } else if (NewPassword.length > PASSWORD_MAX_LENGTH) {
      errors.NewPassword = `New password cannot exceed ${PASSWORD_MAX_LENGTH} characters.`;
    } else if (
      typeof OldPassword === "string" &&
      NewPassword === OldPassword
    ) {
      errors.NewPassword =
        "New password must be different from the old password.";
    }

    if (Object.keys(errors).length > 0) {
      return next(
        new AppError(400, Object.values(errors)[0], { fields: errors })
      );
    }

    return next();
  }

  static validatePayload(req, next, { enforceMinPassword }) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
      return next(new AppError(400, "Request body must be a JSON object."));
    }

    const errors = {};
    const { UserID, Password } = req.body;

    if (typeof UserID !== "string") {
      errors.UserID = "UserID is required and must be a string.";
    } else {
      const trimmedUserId = UserID.trim();
      if (trimmedUserId.length === 0) {
        errors.UserID = "UserID cannot be empty or whitespace only.";
      } else if (trimmedUserId.length > USER_ID_MAX_LENGTH) {
        errors.UserID = `UserID cannot exceed ${USER_ID_MAX_LENGTH} characters.`;
      } else {
        req.body.UserID = trimmedUserId;
      }
    }

    if (typeof Password !== "string" || Password.trim().length === 0) {
      errors.Password = "Password is required and cannot be empty.";
    } else if (
      enforceMinPassword &&
      Password.length < PASSWORD_MIN_LENGTH
    ) {
      errors.Password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
    } else if (Password.length > PASSWORD_MAX_LENGTH) {
      errors.Password = `Password cannot exceed ${PASSWORD_MAX_LENGTH} characters.`;
    }

    if (Object.keys(errors).length > 0) {
      return next(
        new AppError(400, Object.values(errors)[0], { fields: errors })
      );
    }

    return next();
  }
}
