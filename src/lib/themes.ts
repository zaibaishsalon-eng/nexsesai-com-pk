export const THEME_STORAGE_KEY = "nexses-theme";
export const THEMES = [
  { id: "dark", label: "Dark", live: false },
  { id: "light", label: "Light", live: false },
  { id: "system", label: "System", live: false },
  { id: "midnight-blue", label: "Midnight Blue", live: false },
  { id: "forest", label: "Forest", live: false },
  { id: "sunset", label: "Sunset", live: false },
  { id: "lavender", label: "Lavender", live: false },
  { id: "vampire", label: "Vampire", live: false },
  { id: "watch-dogs", label: "Watch Dogs (Live)", live: true },
  { id: "cyber-hacker", label: "Cyber Hacker (Live)", live: true },
  { id: "space-nebula", label: "Space / Nebula (Live)", live: true },
  { id: "neon-waves", label: "Neon Waves (Live)", live: true },
] as const;
export type ThemeId = typeof THEMES[number]["id"];
export function normalizeTheme(value: string | null | undefined): ThemeId {
  return THEMES.find((theme) => theme.id === value)?.id ?? "dark";
}
export function isLiveTheme(value: string): boolean {
  return THEMES.some((theme) => theme.id === value && theme.live);
}
export function resolveAppearance(theme: ThemeId, systemDark: boolean): "dark" | "light" {
  return theme === "light" || (theme === "system" && !systemDark) ? "light" : "dark";
}
export function readTheme(): ThemeId {
  try { return normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY)); }
  catch { return "dark"; }
}