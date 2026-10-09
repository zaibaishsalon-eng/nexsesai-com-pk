import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { normalizeTheme, readTheme, resolveAppearance, THEME_STORAGE_KEY, type ThemeId } from "@/lib/themes";
import { LiveThemeBackground } from "@/components/LiveThemeBackground";

const ThemeContext = createContext<{ theme: ThemeId; setTheme: (value: string) => void }>({ theme: "dark", setTheme: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, updateTheme] = useState<ThemeId>(readTheme);
  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const appearance = resolveAppearance(theme, media.matches);
      const root = document.documentElement;
      root.classList.toggle("dark", appearance === "dark");
      root.classList.toggle("light", appearance === "light");
      root.dataset.theme = theme;
      root.style.colorScheme = appearance;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
  useLayoutEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) updateTheme(normalizeTheme(event.newValue));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const setTheme = (value: string) => {
    const next = normalizeTheme(value);
    try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* Keep selection usable when storage is unavailable. */ }
    updateTheme(next);
  };
  return <ThemeContext.Provider value={{ theme, setTheme }}><LiveThemeBackground theme={theme} />{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);