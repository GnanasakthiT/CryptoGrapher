export const USER_ID_MAX_LENGTH = 80;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;

/**
 * Validates UserID and Password fields in the UI layer for login and registration.
 */
export function validateAuthForm(
  { UserID, Password, ConfirmPassword = "" },
  { isNewUser = false } = {}
) {
  const errors = {};
  const trimmedUserId = typeof UserID === "string" ? UserID.trim() : "";

  if (!trimmedUserId) {
    errors.UserID = "UserID is required and cannot be empty.";
  } else if (trimmedUserId.length > USER_ID_MAX_LENGTH) {
    errors.UserID = `UserID cannot exceed ${USER_ID_MAX_LENGTH} characters.`;
  }

  if (typeof Password !== "string" || Password.trim().length === 0) {
    errors.Password = "Password is required and cannot be empty.";
  } else if (isNewUser && Password.length < PASSWORD_MIN_LENGTH) {
    errors.Password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (Password.length > PASSWORD_MAX_LENGTH) {
    errors.Password = `Password cannot exceed ${PASSWORD_MAX_LENGTH} characters.`;
  }

  if (isNewUser && !errors.Password && Password !== ConfirmPassword) {
    errors.ConfirmPassword = "Passwords do not match.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      UserID: trimmedUserId,
      Password,
    },
  };
}

/**
 * Validates UserID, OldPassword, NewPassword, and ConfirmNewPassword in the UI layer.
 */
export function validateResetPasswordForm({
  UserID,
  OldPassword,
  NewPassword,
  ConfirmNewPassword = "",
}) {
  const errors = {};
  const trimmedUserId = typeof UserID === "string" ? UserID.trim() : "";

  if (!trimmedUserId) {
    errors.UserID = "UserID is required and cannot be empty.";
  } else if (trimmedUserId.length > USER_ID_MAX_LENGTH) {
    errors.UserID = `UserID cannot exceed ${USER_ID_MAX_LENGTH} characters.`;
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
  } else if (NewPassword === OldPassword) {
    errors.NewPassword =
      "New password must be different from the old password.";
  }

  if (!errors.NewPassword && NewPassword !== ConfirmNewPassword) {
    errors.ConfirmNewPassword = "New passwords do not match.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    normalized: {
      UserID: trimmedUserId,
      OldPassword,
      NewPassword,
    },
  };
}
