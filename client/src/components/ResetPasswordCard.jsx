import { useState } from "react";
import { authApi } from "../services/AuthApiClient";
import {
  PASSWORD_MAX_LENGTH,
  USER_ID_MAX_LENGTH,
  validateResetPasswordForm,
} from "../validators/authFormValidator";

/**
 * Password reset card verifying UserID & old password before storing a new password.
 */
export function ResetPasswordCard({ initialUserId = "", onBackToSignIn }) {
  const [userId, setUserId] = useState(initialUserId);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const runValidation = (nextUserId, nextOld, nextNew, nextConfirm) => {
    const result = validateResetPasswordForm({
      UserID: nextUserId,
      OldPassword: nextOld,
      NewPassword: nextNew,
      ConfirmNewPassword: nextConfirm,
    });
    setFieldErrors(result.errors);
    return result;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setSuccessMessage("");
    setTouched({
      UserID: true,
      OldPassword: true,
      NewPassword: true,
      ConfirmNewPassword: true,
    });

    const validation = runValidation(
      userId,
      oldPassword,
      newPassword,
      confirmNewPassword
    );
    if (!validation.isValid) {
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword(validation.normalized);
      setSuccessMessage(
        "Password updated successfully. You can now sign in with your new password."
      );
      setOldPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setFieldErrors({});
      setTouched({});
    } catch (err) {
      setServerError(err.message || "Password reset failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field) =>
    `w-full rounded-lg border bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
      touched[field] && fieldErrors[field]
        ? "border-rose-500 focus:ring-rose-500/40"
        : "border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/40"
    }`;

  return (
    <div className="mx-auto mt-10 w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
      <div className="mb-5 text-center">
        <h2 className="text-2xl font-bold text-white">Reset Password</h2>
        <p className="mt-1 text-sm text-slate-400">
          Verify your UserID and old password to set a new password.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-sm text-rose-200"
        >
          {serverError}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-emerald-700/50 bg-emerald-950/80 px-4 py-2.5 text-sm text-emerald-200"
        >
          {successMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="reset-userid"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            UserID <span className="text-rose-400">*</span>
          </label>
          <input
            id="reset-userid"
            type="text"
            value={userId}
            maxLength={USER_ID_MAX_LENGTH}
            autoComplete="username"
            placeholder="Enter your UserID"
            onChange={(e) => {
              const val = e.target.value;
              setUserId(val);
              setTouched((prev) => ({ ...prev, UserID: true }));
              runValidation(val, oldPassword, newPassword, confirmNewPassword);
            }}
            className={inputClass("UserID")}
          />
          {touched.UserID && fieldErrors.UserID && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.UserID}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="reset-old-password"
              className="text-sm font-medium text-slate-200"
            >
              Old Password <span className="text-rose-400">*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              {showPasswords ? "Hide" : "Show"}
            </button>
          </div>
          <input
            id="reset-old-password"
            type={showPasswords ? "text" : "password"}
            value={oldPassword}
            maxLength={PASSWORD_MAX_LENGTH}
            autoComplete="current-password"
            placeholder="Enter your old password"
            onChange={(e) => {
              const val = e.target.value;
              setOldPassword(val);
              setTouched((prev) => ({ ...prev, OldPassword: true }));
              runValidation(userId, val, newPassword, confirmNewPassword);
            }}
            className={inputClass("OldPassword")}
          />
          {touched.OldPassword && fieldErrors.OldPassword && (
            <p className="mt-1 text-xs text-rose-400">
              {fieldErrors.OldPassword}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reset-new-password"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            New Password <span className="text-rose-400">*</span>
          </label>
          <input
            id="reset-new-password"
            type={showPasswords ? "text" : "password"}
            value={newPassword}
            maxLength={PASSWORD_MAX_LENGTH}
            autoComplete="new-password"
            placeholder="At least 6 characters"
            onChange={(e) => {
              const val = e.target.value;
              setNewPassword(val);
              setTouched((prev) => ({ ...prev, NewPassword: true }));
              runValidation(userId, oldPassword, val, confirmNewPassword);
            }}
            className={inputClass("NewPassword")}
          />
          {touched.NewPassword && fieldErrors.NewPassword && (
            <p className="mt-1 text-xs text-rose-400">
              {fieldErrors.NewPassword}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reset-confirm-new-password"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            Confirm New Password <span className="text-rose-400">*</span>
          </label>
          <input
            id="reset-confirm-new-password"
            type={showPasswords ? "text" : "password"}
            value={confirmNewPassword}
            maxLength={PASSWORD_MAX_LENGTH}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            onChange={(e) => {
              const val = e.target.value;
              setConfirmNewPassword(val);
              setTouched((prev) => ({ ...prev, ConfirmNewPassword: true }));
              runValidation(userId, oldPassword, newPassword, val);
            }}
            className={inputClass("ConfirmNewPassword")}
          />
          {touched.ConfirmNewPassword && fieldErrors.ConfirmNewPassword && (
            <p className="mt-1 text-xs text-rose-400">
              {fieldErrors.ConfirmNewPassword}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Updating..." : "Update Password"}
        </button>

        <div className="text-center">
          <button
            type="button"
            onClick={() => onBackToSignIn(userId)}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300 hover:underline"
          >
            Back to Sign In
          </button>
        </div>
      </form>
    </div>
  );
}
