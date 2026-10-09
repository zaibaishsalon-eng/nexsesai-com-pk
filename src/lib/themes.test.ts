import { describe, expect, it } from "vitest";
import { isLiveTheme, normalizeTheme, readTheme, resolveAppearance, THEMES, THEME_STORAGE_KEY } from "./themes";

describe("theme rules", () => {
  for (const id of ["watch-dogs", "cyber-hacker", "space-nebula", "neon-waves"]) {
    it(`${id} enables a live background`, () => expect(isLiveTheme(id)).toBe(true));
  }
  for (const id of ["dark", "light", "system", "midnight-blue", "forest", "sunset", "lavender", "vampire"]) {
    it(`${id} remains static`, () => expect(isLiveTheme(id)).toBe(false));
  }
  it("preserves all twelve explicitly named choices", () => expect(THEMES).toHaveLength(12));
  it("restores a live selection after reload", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "watch-dogs");
    expect(readTheme()).toBe("watch-dogs");
    localStorage.removeItem(THEME_STORAGE_KEY);
  });
  it("follows system appearance without changing the saved theme", () => {
    expect(resolveAppearance("system", false)).toBe("light");
    expect(resolveAppearance("system", true)).toBe("dark");
  });
  it("safely handles obsolete selections", () => expect(normalizeTheme("unknown")).toBe("dark"));
});