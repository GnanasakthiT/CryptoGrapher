import { useState } from "react";
import { authApi } from "../services/AuthApiClient";
import {
  PASSWORD_MAX_LENGTH,
  USER_ID_MAX_LENGTH,
  validateAuthForm,
} from "../validators/authFormValidator";
import { ResetPasswordCard } from "./ResetPasswordCard";

/**
 * Authentication card supporting New User registration, Sign In, and Password Reset.
 */
export function AuthCard({ onAuthenticated }) {
  const [isNewUser, setIsNewUser] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const runValidation = (
    nextUserId,
    nextPassword,
    nextConfirm,
    nextIsNewUser = isNewUser
  ) => {
    const result = validateAuthForm(
      {
        UserID: nextUserId,
        Password: nextPassword,
        ConfirmPassword: nextConfirm,
      },
      { isNewUser: nextIsNewUser }
    );
    setFieldErrors(result.errors);
    return result;
  };

  const switchMode = (newUserMode) => {
    setIsNewUser(newUserMode);
    setServerError("");
    setFieldErrors({});
    setTouched({});
    setConfirmPassword("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    setTouched({ UserID: true, Password: true, ConfirmPassword: true });

    const validation = runValidation(userId, password, confirmPassword);
    if (!validation.isValid) {
      return;
    }

    setSubmitting(true);
    try {
      const result = isNewUser
        ? await authApi.register(validation.normalized)
        : await authApi.login(validation.normalized);
      onAuthenticated(result);
    } catch (err) {
      setServerError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isResetMode) {
    return (
      <ResetPasswordCard
        initialUserId={userId}
        onBackToSignIn={(updatedUserId) => {
          setIsResetMode(false);
          setIsNewUser(false);
          if (updatedUserId) {
            setUserId(updatedUserId);
          }
          setPassword("");
          setServerError("");
          setFieldErrors({});
          setTouched({});
        }}
      />
    );
  }

  return (
    <div className="mx-auto mt-10 w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
      <div className="mb-5 text-center">
        <h2 className="text-2xl font-bold text-white">
          {isNewUser ? "Create Account" : "Sign In"}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isNewUser
            ? "Choose a unique UserID and password to register."
            : "Enter your UserID and password to unlock CryptoGrapher."}
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 rounded-lg border border-slate-800 bg-slate-950 p-1">
        <button
          type="button"
          onClick={() => switchMode(false)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
            !isNewUser
              ? "bg-indigo-600 text-white"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          Existing User
        </button>
        <button
          type="button"
          onClick={() => switchMode(true)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
            isNewUser
              ? "bg-indigo-600 text-white"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          New User
        </button>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-sm text-rose-200"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="auth-userid"
            className="mb-1.5 block text-sm font-medium text-slate-200"
          >
            UserID <span className="text-rose-400">*</span>
          </label>
          <input
            id="auth-userid"
            type="text"
            value={userId}
            maxLength={USER_ID_MAX_LENGTH}
            autoComplete="username"
            placeholder="Enter your UserID"
            onChange={(e) => {
              const val = e.target.value;
              setUserId(val);
              setTouched((prev) => ({ ...prev, UserID: true }));
              runValidation(val, password, confirmPassword);
            }}
            className={`w-full rounded-lg border bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
              touched.UserID && fieldErrors.UserID
                ? "border-rose-500 focus:ring-rose-500/40"
                : "border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/40"
            }`}
          />
          {touched.UserID && fieldErrors.UserID && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.UserID}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="auth-password"
              className="text-sm font-medium text-slate-200"
            >
              Password <span className="text-rose-400">*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <input
            id="auth-password"
            type={showPassword ? "text" : "password"}
            value={password}
            maxLength={PASSWORD_MAX_LENGTH}
            autoComplete={isNewUser ? "new-password" : "current-password"}
            placeholder={
              isNewUser ? "At least 6 characters" : "Enter your password"
            }
            onChange={(e) => {
              const val = e.target.value;
              setPassword(val);
              setTouched((prev) => ({ ...prev, Password: true }));
              runValidation(userId, val, confirmPassword);
            }}
            className={`w-full rounded-lg border bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
              touched.Password && fieldErrors.Password
                ? "border-rose-500 focus:ring-rose-500/40"
                : "border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/40"
            }`}
          />
          {touched.Password && fieldErrors.Password && (
            <p className="mt-1 text-xs text-rose-400">{fieldErrors.Password}</p>
          )}
        </div>

        {isNewUser && (
          <div>
            <label
              htmlFor="auth-confirm-password"
              className="mb-1.5 block text-sm font-medium text-slate-200"
            >
              Confirm Password <span className="text-rose-400">*</span>
            </label>
            <input
              id="auth-confirm-password"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              maxLength={PASSWORD_MAX_LENGTH}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              onChange={(e) => {
                const val = e.target.value;
                setConfirmPassword(val);
                setTouched((prev) => ({ ...prev, ConfirmPassword: true }));
                runValidation(userId, password, val);
              }}
              className={`w-full rounded-lg border bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
                touched.ConfirmPassword && fieldErrors.ConfirmPassword
                  ? "border-rose-500 focus:ring-rose-500/40"
                  : "border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/40"
              }`}
            />
            {touched.ConfirmPassword && fieldErrors.ConfirmPassword && (
              <p className="mt-1 text-xs text-rose-400">
                {fieldErrors.ConfirmPassword}
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? "Please wait..."
            : isNewUser
            ? "Create Account & Sign In"
            : "Verify & Sign In"}
        </button>

        {!isNewUser && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setIsResetMode(true);
                setServerError("");
                setFieldErrors({});
                setTouched({});
              }}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 hover:underline"
            >
              Reset password?
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
