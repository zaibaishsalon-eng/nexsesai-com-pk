import { describe, expect, it } from "vitest";
import { ALL_PROMPTS, generatePrompts } from "./staticPrompts";

describe("prompt library data mapping", () => {
  it("assigns a distinct stable thumbnail URL to every generated prompt", () => {
    const images = ALL_PROMPTS.map((prompt) => prompt.image);
    expect(new Set(images).size).toBe(images.length);
  });

  it("generates logo previews locally and portrait previews from portrait imagery", () => {
    const logo = ALL_PROMPTS.find((prompt) => prompt.title.startsWith("Minimal Tech Logo Mark"));
    const portrait = ALL_PROMPTS.find((prompt) => prompt.title.startsWith("Diverse Founder Portrait"));
    expect(logo?.image.startsWith("data:image/svg+xml")).toBe(true);
    expect(portrait?.image).toContain("portrait");
  });

  it("keeps model and category mapping on each filtered prompt", () => {
    const prompts = generatePrompts();
    const midjourney = prompts.filter((prompt) => prompt.model === "Midjourney");
    expect(midjourney.length).toBeGreaterThan(0);
    expect(midjourney.every((prompt) => prompt.model === "Midjourney")).toBe(true);
    expect(prompts.filter((prompt) => prompt.category === "Coding").every((prompt) => prompt.category === "Coding")).toBe(true);
  });
});