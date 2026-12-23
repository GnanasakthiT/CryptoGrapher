/**
 * Top header displaying the app title, centered AI Mode button, user info, session timer, and logout.
 */
export function AppHeader({
  currentUser,
  viewMode,
  formattedTime,
  isExpiringSoon,
  onToggleAiMode,
  onLogout,
}) {
  const isAiMode = viewMode === "ai";

  return (
    <header className="grid grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-white">
          CryptoGrapher
        </h1>
        <p className="text-sm text-slate-400">
          AES-256-GCM encrypted notes workspace backed by MongoDB
        </p>
      </div>

      <div className="flex justify-start md:justify-center">
        {currentUser && (
          <button
            type="button"
            onClick={onToggleAiMode}
            aria-pressed={isAiMode}
            className={`group inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold tracking-wide text-white shadow-lg transition hover:scale-[1.03] focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
              isAiMode
                ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500"
                : "bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:via-violet-500 hover:to-fuchsia-500"
            }`}
          >
            <span aria-hidden="true">✦</span>
            <span>{isAiMode ? "AI Mode: ON" : "AI Mode"}</span>
          </button>
        )}
      </div>

      <div className="flex justify-start md:justify-end">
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
      </div>
    </header>
  );
}
