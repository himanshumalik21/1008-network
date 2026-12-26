"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

const THEME_STORAGE_KEY = "1008-theme";
const LEGACY_COMMUNITY_KEY = "1008-community-theme";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  mounted: boolean;
  setTheme: (next: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  mounted: false,
  setTheme: () => {},
});

function isThemePreference(value: string | null): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(stored)) return stored;
    const legacy = window.localStorage.getItem(LEGACY_COMMUNITY_KEY);
    if (legacy === "dark" || legacy === "light") return legacy;
  } catch {
    // Storage access optional
  }
  return "system";
}

function applyRootTheme(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const initialPref = readStoredPreference();
    const initialSys: ResolvedTheme = media.matches ? "dark" : "light";

    setThemeState(initialPref);
    setSystemTheme(initialSys);
    setMounted(true);
    applyRootTheme(initialPref === "system" ? initialSys : initialPref);

    const onMediaChange = (event: MediaQueryListEvent) => {
      const nextSys: ResolvedTheme = event.matches ? "dark" : "light";
      setSystemTheme(nextSys);
      const currentPref = readStoredPreference();
      if (currentPref === "system") {
        applyRootTheme(nextSys);
      }
    };

    const onStorageChange = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const nextPref = isThemePreference(event.newValue) ? event.newValue : "system";
      setThemeState(nextPref);
      applyRootTheme(nextPref === "system" ? getSystemTheme() : nextPref);
    };

    media.addEventListener("change", onMediaChange);
    window.addEventListener("storage", onStorageChange);
    return () => {
      media.removeEventListener("change", onMediaChange);
      window.removeEventListener("storage", onStorageChange);
    };
  }, []);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    const nextSys = getSystemTheme();
    setSystemTheme(nextSys);
    const resolved = next === "system" ? nextSys : next;
    applyRootTheme(resolved);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      window.localStorage.setItem(LEGACY_COMMUNITY_KEY, resolved);
    } catch {
      // Storage access optional
    }
  }, []);

  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

  const value = useMemo(
    () => ({ theme, resolvedTheme, mounted, setTheme }),
    [theme, resolvedTheme, mounted, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

export const THEME_INIT_SCRIPT = `
(() => {
  try {
    var pref = localStorage.getItem('${THEME_STORAGE_KEY}');
    if (pref !== 'system' && pref !== 'light' && pref !== 'dark') {
      var legacy = localStorage.getItem('${LEGACY_COMMUNITY_KEY}');
      pref = (legacy === 'dark' || legacy === 'light') ? legacy : 'system';
    }
    var sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var resolved = pref === 'system' ? (sysDark ? 'dark' : 'light') : pref;
    var root = document.documentElement;
    root.dataset.theme = resolved;
    root.classList.toggle('dark', resolved === 'dark');
    root.style.colorScheme = resolved;
  } catch (e) {}
})();
`;
