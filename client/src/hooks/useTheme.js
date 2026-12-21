import { useCallback, useEffect, useRef, useState } from "react";
import { authApi } from "../services/AuthApiClient";

const THEME_STORAGE_KEY = "cg_ui_theme";
const VALID_THEMES = new Set(["light", "dark", "mixed"]);

function readStoredTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return VALID_THEMES.has(saved) ? saved : "light";
  } catch {
    return "light";
  }
}

function persistStoredTheme(nextTheme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch {
    // Ignore storage errors (e.g., private mode quota)
  }
}

/**
 * Manages Light, Dark, and Mixed UI themes globally across all pages and per-user DB persistence.
 */
export function useTheme(currentUser, setCurrentUser, onError) {
  const [theme, setTheme] = useState(readStoredTheme);
  const [savingTheme, setSavingTheme] = useState(false);
  const pickedBeforeLoginRef = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    persistStoredTheme(theme);
  }, [theme]);

  const applySavedTheme = useCallback((savedTheme) => {
    const resolved = VALID_THEMES.has(savedTheme) ? savedTheme : "light";
    pickedBeforeLoginRef.current = false;
    setTheme(resolved);
    persistStoredTheme(resolved);
  }, []);

  const syncThemeAfterAuth = useCallback(
    async (user, token) => {
      const dbTheme = VALID_THEMES.has(user?.Theme) ? user.Theme : "light";
      if (pickedBeforeLoginRef.current && theme !== dbTheme) {
        pickedBeforeLoginRef.current = false;
        setSavingTheme(true);
        try {
          const updated = await authApi.updateTheme(theme, token);
          setCurrentUser((prev) =>
            prev ? { ...prev, Theme: updated.Theme } : prev
          );
        } catch (err) {
          setTheme(dbTheme);
          persistStoredTheme(dbTheme);
          onError(err.message || "Failed to save theme preference.");
        } finally {
          setSavingTheme(false);
        }
        return;
      }
      pickedBeforeLoginRef.current = false;
      setTheme(dbTheme);
      persistStoredTheme(dbTheme);
    },
    [theme, setCurrentUser, onError]
  );

  const selectTheme = useCallback(
    async (nextTheme) => {
      if (!VALID_THEMES.has(nextTheme) || nextTheme === theme) return;
      const prevTheme = theme;
      setTheme(nextTheme);
      persistStoredTheme(nextTheme);
      if (!currentUser) {
        pickedBeforeLoginRef.current = true;
        return;
      }
      setSavingTheme(true);
      try {
        const updated = await authApi.updateTheme(nextTheme);
        setCurrentUser((prev) =>
          prev ? { ...prev, Theme: updated.Theme } : prev
        );
      } catch (err) {
        setTheme(prevTheme);
        persistStoredTheme(prevTheme);
        onError(err.message || "Failed to save theme preference.");
      } finally {
        setSavingTheme(false);
      }
    },
    [theme, currentUser, setCurrentUser, onError]
  );

  return {
    theme,
    savingTheme,
    applySavedTheme,
    syncThemeAfterAuth,
    selectTheme,
  };
}
