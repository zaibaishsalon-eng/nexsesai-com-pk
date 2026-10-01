export type PromptCategory = "Images" | "Text" | "Coding";
export type PromptModel = "Nexses AI" | "ChatGPT" | "Gemini" | "Midjourney" | "Flux";

export interface BasePrompt {
  title: string;
  prompt: string;
  category: PromptCategory;
  model: PromptModel;
  image: string;
}

export interface PromptItem extends BasePrompt {
  id: string;
  variation: string;
}

export const MODEL_STYLES: Record<PromptModel, string> = {
  "Nexses AI": "bg-primary/20 text-primary border-primary/40 shadow-glow",
  ChatGPT: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  Gemini: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Midjourney: "bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/30",
  Flux: "bg-amber-500/15 text-amber-400 border-amber-500/30",
};

/** Pill styling for the active state of each model filter button. */
export const MODEL_PILL_ACTIVE: Record<PromptModel, string> = {
  "Nexses AI": "bg-gradient-primary text-primary-foreground border-transparent shadow-glow",
  ChatGPT: "bg-emerald-500 text-white border-emerald-400",
  Gemini: "bg-blue-500 text-white border-blue-400",
  Midjourney: "bg-fuchsia-500 text-white border-fuchsia-400",
  Flux: "bg-amber-500 text-black border-amber-400",
};

export const CATEGORY_STYLES: Record<PromptCategory, string> = {
  Images: "bg-primary/15 text-primary border-primary/30",
  Text: "bg-accent/15 text-accent border-accent/30",
  Coding: "bg-secondary text-secondary-foreground border-border",
};

export const CATEGORIES: (PromptCategory | "All")[] = ["All", "Images", "Text", "Coding"];
export const MODELS: (PromptModel | "All")[] = [
  "All",
  "Nexses AI",
  "ChatGPT",
  "Gemini",
  "Midjourney",
  "Flux",
];

/** Hand-written seed prompts. Keep this list small — variations are generated. */
export const BASE_PROMPTS: BasePrompt[] = [
  {
    title: "Neon City Sports Car",
    category: "Images",
    model: "Midjourney",
    prompt:
      "A sleek cinematic red sports car driving through a futuristic neon-lit city at night, reflections on wet asphalt, motion blur, 8k resolution, highly detailed, photorealistic --ar 16:9",
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Astronaut Portrait",
    category: "Images",
    model: "Flux",
    prompt:
      "Ultra-detailed portrait of an astronaut floating in deep space, helmet visor reflecting a distant galaxy, soft rim lighting, cinematic depth of field, hyperrealistic.",
    image: "https://images.unsplash.com/photo-1454789548928-9efd52dc4031?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Misty Mountain Cabin",
    category: "Images",
    model: "Midjourney",
    prompt:
      "A cozy wooden cabin on a misty mountain ridge at sunrise, warm light glowing from windows, pine forest, volumetric fog, matte painting style, ultra wide shot.",
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Cyberpunk Street Market",
    category: "Images",
    model: "Flux",
    prompt:
      "Bustling cyberpunk street market at night, holographic signs, vendors selling glowing tech gadgets, rain-slicked streets, Blade Runner mood, 35mm film grain.",
    image: "https://images.unsplash.com/photo-1515630278258-407f66498911?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Minimal Product Shot",
    category: "Images",
    model: "Gemini",
    prompt:
      "Minimalist studio product photograph of wireless headphones floating on a soft pastel gradient background, dramatic soft shadows, commercial advertising quality, centered composition.",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Blog Post Writer",
    category: "Text",
    model: "ChatGPT",
    prompt:
      "Act as an expert content writer. Write a 1000-word SEO-optimized blog post about [topic]. Use a friendly tone, include a catchy introduction, 4 H2 sections with actionable tips, and a conclusion with a call to action.",
    image: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Email Polisher",
    category: "Text",
    model: "Gemini",
    prompt:
      "Rewrite the following email to be professional, concise, and persuasive. Keep it under 150 words, open with a clear purpose, and end with a specific next step: [paste email].",
    image: "https://images.unsplash.com/photo-1596526131083-e8c633c948d2?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Story Idea Generator",
    category: "Text",
    model: "ChatGPT",
    prompt:
      "Give me 5 original short-story premises that combine [genre A] with [genre B]. For each, include a one-line hook, a protagonist with a flaw, and a twist ending.",
    image: "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Social Media Hooks",
    category: "Text",
    model: "Gemini",
    prompt:
      "Write 10 scroll-stopping opening hooks for a short video about [topic]. Mix curiosity gaps, bold claims, and questions. Keep each under 12 words.",
    image: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "React Component Builder",
    category: "Coding",
    model: "ChatGPT",
    prompt:
      "Act as a senior React engineer. Build a reusable [component] in TypeScript with Tailwind CSS. Include props interface, loading and error states, accessibility attributes, and a short usage example.",
    image: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "SQL Query Optimizer",
    category: "Coding",
    model: "Gemini",
    prompt:
      "Review this SQL query for performance issues: [paste query]. Suggest indexes, rewrite subqueries as joins where beneficial, and explain each change in one sentence.",
    image: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Bug Detective",
    category: "Coding",
    model: "ChatGPT",
    prompt:
      "You are a debugging expert. Given this error message and code snippet, identify the root cause, explain why it happens, and provide a corrected version with comments: [paste code].",
    image: "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=800&q=80",
  },
];

/** Variation modifiers per category: label + text appended to the base prompt. */
const VARIATIONS: Record<PromptCategory, { label: string; suffix: string }[]> = {
  Images: [
    { label: "Cinematic", suffix: "Cinematic anamorphic lighting, shallow depth of field, film-still framing." },
    { label: "Neon Noir", suffix: "Neon noir palette, heavy contrast, magenta and cyan rim light." },
    { label: "Watercolor", suffix: "Loose watercolor washes on textured paper, soft bleeding edges." },
    { label: "3D Render", suffix: "Octane 3D render, subsurface scattering, studio HDRI lighting." },
    { label: "Anime", suffix: "Modern anime key-visual style, crisp linework, vivid cel shading." },
    { label: "Minimal", suffix: "Minimalist composition, negative space, two-tone palette." },
    { label: "Retro Film", suffix: "1980s 35mm film look, halation, warm faded grain." },
    { label: "Isometric", suffix: "Isometric view, clean geometry, soft pastel gradients." },
    { label: "Macro", suffix: "Extreme macro detail, razor-thin focus plane, dew-like highlights." },
    { label: "Golden Hour", suffix: "Golden-hour backlight, long shadows, warm atmospheric haze." },
    { label: "Blueprint", suffix: "Technical blueprint aesthetic, fine white linework on deep blue." },
    { label: "Hyperreal", suffix: "Hyperreal 8k detail, physically accurate materials and reflections." },
    { label: "Dreamcore", suffix: "Dreamlike surreal atmosphere, floating particles, pastel fog." },
    { label: "Monochrome", suffix: "High-contrast black and white, dramatic chiaroscuro." },
    { label: "Vaporwave", suffix: "Vaporwave grid horizon, chrome text vibe, sunset gradient." },
    { label: "Studio Ghibli", suffix: "Hand-painted storybook backgrounds, lush warm nostalgia." },
    { label: "Long Exposure", suffix: "Long-exposure light trails, silky motion, tripod-stable framing." },
    { label: "Poster Art", suffix: "Bold graphic poster art, flat shapes, screen-print texture." },
  ],
  Text: [
    { label: "Concise", suffix: "Keep the output tight and skimmable — no filler sentences." },
    { label: "Storytelling", suffix: "Wrap the output in a short narrative with a hook and payoff." },
    { label: "Data-Driven", suffix: "Support each point with a statistic or concrete example." },
    { label: "Beginner Friendly", suffix: "Explain every term simply, as if to a curious beginner." },
    { label: "Expert Tone", suffix: "Write for an expert audience; assume deep domain knowledge." },
    { label: "Persuasive", suffix: "Use persuasive copywriting: problem, agitation, solution." },
    { label: "Bullet Format", suffix: "Return the answer as clean nested bullet points only." },
    { label: "Table Format", suffix: "Return the answer as a markdown table with clear column headers." },
    { label: "Playful", suffix: "Use a witty, playful voice with light humor." },
    { label: "Formal", suffix: "Use a formal, professional register suitable for executives." },
    { label: "Step-by-Step", suffix: "Break the answer into numbered steps a reader can follow today." },
    { label: "Critique Mode", suffix: "End with a short critique of the weakest part of your own answer." },
    { label: "SEO Focused", suffix: "Weave in target keywords naturally and add a meta description." },
    { label: "Localized", suffix: "Adapt tone, examples, and references for [target country]." },
    { label: "Short-Form", suffix: "Compress the result into a version usable as a social caption." },
    { label: "Long-Form", suffix: "Expand into a thorough long-form piece with sub-sections." },
    { label: "Q&A Style", suffix: "Structure the output as a question-and-answer interview." },
    { label: "Checklist", suffix: "Finish with a copy-paste checklist summarising the key actions." },
  ],
  Coding: [
    { label: "TypeScript", suffix: "Use strict TypeScript with fully typed inputs and outputs." },
    { label: "Python", suffix: "Provide the solution in modern Python with type hints." },
    { label: "With Tests", suffix: "Include unit tests covering the happy path and edge cases." },
    { label: "Performance", suffix: "Optimise for performance and note the time/space complexity." },
    { label: "Security Review", suffix: "Call out security risks and how to mitigate each one." },
    { label: "Refactor", suffix: "Refactor for readability and explain each change briefly." },
    { label: "Beginner Notes", suffix: "Add inline comments explaining the logic for a junior dev." },
    { label: "Production Ready", suffix: "Add error handling, logging, and graceful failure paths." },
    { label: "Accessibility", suffix: "Ensure full keyboard and screen-reader accessibility." },
    { label: "Mobile First", suffix: "Design mobile-first and note responsive breakpoints." },
    { label: "No Dependencies", suffix: "Use zero third-party dependencies — standard library only." },
    { label: "Documentation", suffix: "Include a short README section with usage examples." },
    { label: "Migration Safe", suffix: "Make the change backwards compatible and reversible." },
    { label: "CLI Version", suffix: "Also provide a small command-line version of the solution." },
    { label: "Edge Cases", suffix: "List every edge case you considered before the final code." },
    { label: "Code Review", suffix: "Review the result as a strict senior reviewer would." },
    { label: "Debug Trace", suffix: "Add temporary debug logging to trace the execution flow." },
    { label: "Explain Only", suffix: "Explain the approach in plain language before writing code." },
  ],
};

/**
 * Multiplies the seed prompts by their category variations.
 * 12 base prompts x 18 variations = 216 cards, generated at runtime.
 */
export function generatePrompts(basePrompts: BasePrompt[] = BASE_PROMPTS): PromptItem[] {
  const items: PromptItem[] = [];
  basePrompts.forEach((base, baseIndex) => {
    VARIATIONS[base.category].forEach((variation, vIndex) => {
      items.push({
        ...base,
        id: `${baseIndex}-${vIndex}`,
        variation: variation.label,
        title: `${base.title} — ${variation.label}`,
        prompt: `${base.prompt} ${variation.suffix}`,
      });
    });
  });
  return items;
}

export const ALL_PROMPTS: PromptItem[] = generatePrompts();
