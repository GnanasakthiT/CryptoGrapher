/**
 * Top header displaying the app title, current user info, session timer, and logout control.
 */
export function AppHeader({
  currentUser,
  formattedTime,
  isExpiringSoon,
  onLogout,
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-white">
          CryptoGrapher
        </h1>
        <p className="text-sm text-slate-400">
          AES-256-GCM encrypted notes workspace backed by MongoDB
        </p>
      </div>

      {currentUser && (
        <div className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-xs">
          <div>
            <div className="font-semibold text-indigo-300">
              {currentUser.UserID}
            </div>
            <div className="text-slate-400">
              Last login:{" "}
              {currentUser.LastLogin
                ? new Date(currentUser.LastLogin).toLocaleString()
                : "First login"}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={onLogout}
              className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 font-medium text-slate-200 hover:bg-slate-700"
            >
              Logout
            </button>
            <span
              aria-live="polite"
              className={`font-mono text-[11px] ${
                isExpiringSoon
                  ? "font-semibold text-rose-400"
                  : "text-slate-400"
              }`}
            >
              Session: {formattedTime}
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
