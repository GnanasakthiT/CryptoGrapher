const THEME_OPTIONS = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "mixed", label: "Mixed" },
];

/**
 * Centered bottom theme selector allowing users to switch between Light, Dark, and Mixed UI themes.
 */
export function ThemeSelector({ theme, saving = false, onSelectTheme }) {
  return (
    <footer className="mt-8 flex flex-col items-center justify-center gap-2 pb-4">
      <div
        role="group"
        aria-label="UI theme selector"
        className="theme-bar inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1.5 shadow-lg"
      >
        <span className="px-2.5 text-xs font-medium text-slate-400">
          Theme:
        </span>
        {THEME_OPTIONS.map((option) => {
          const isActive = theme === option.id;
          return (
            <button
              key={option.id}
              type="button"
              disabled={saving}
              aria-pressed={isActive}
              onClick={() => onSelectTheme(option.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:cursor-not-allowed disabled:opacity-60 ${
                isActive
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </footer>
  );
}
