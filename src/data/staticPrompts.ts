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
  {
    title: "Nexses Dream Scene",
    category: "Images",
    model: "Nexses AI",
    prompt:
      "Generate a breathtaking futuristic dreamscape with floating crystal islands, glowing bio-luminescent plants and a violet aurora sky, ultra sharp, cinematic lighting, 8k.",
    image: "https://images.unsplash.com/photo-1535868463750-c78d9543614f?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Nexses Brand Visual",
    category: "Images",
    model: "Nexses AI",
    prompt:
      "Create a premium tech brand visual: dark glass surface, neon gradient light trails forming an abstract logo mark, soft reflections, studio product lighting.",
    image: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Minimal Tech Logo Mark",
    category: "Images",
    model: "Gemini",
    prompt: "Design a distinctive, scalable logo for [brand]: simple geometric mark, balanced negative space, two-color palette, clean vector edges, and a memorable silhouette.",
    image: "",
  },
  {
    title: "Diverse Founder Portrait",
    category: "Images",
    model: "ChatGPT",
    prompt: "Create a natural, editorial founder portrait of a confident person in a modern workspace, authentic expression, soft window light, inclusive and professional, documentary photography.",
    image: "",
  },
  {
    title: "Nexses Assistant Brief",
    category: "Text",
    model: "Nexses AI",
    prompt:
      "You are Nexses AI. Turn my rough notes into a clear, confident brief with a summary, key points, risks, and next actions: [paste notes].",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Nexses App Blueprint",
    category: "Coding",
    model: "Nexses AI",
    prompt:
      "Act as Nexses AI engineering lead. Plan a production web app for [idea]: data model, screens, auth rules, and a build order with milestones.",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80",
  },
];

/** A distinct image for each variation style, so no two styles repeat a photo. */
export const STYLE_IMAGES: Record<string, string> = {
  Cinematic: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
  "Neon Noir": "https://images.unsplash.com/photo-1545972154-9bb223aac798?auto=format&fit=crop&w=800&q=80",
  Watercolor: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80",
  "3D Render": "https://images.unsplash.com/photo-1617791160536-598cf32026fb?auto=format&fit=crop&w=800&q=80",
  Anime: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80",
  Minimal: "https://images.unsplash.com/photo-1507646227500-4d389b0012be?auto=format&fit=crop&w=800&q=80",
  "Retro Film": "https://images.unsplash.com/photo-1495121605193-b116b5b9c5fe?auto=format&fit=crop&w=800&q=80",
  Isometric: "https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=800&q=80",
  Macro: "https://images.unsplash.com/photo-1498536136493-9d0a1c0b0b1a?auto=format&fit=crop&w=800&q=80",
  "Golden Hour": "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=800&q=80",
  Blueprint: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80",
  Hyperreal: "https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=800&q=80",
  Dreamcore: "https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=800&q=80",
  Monochrome: "https://images.unsplash.com/photo-1476231790875-016a80c274f3?auto=format&fit=crop&w=800&q=80",
  Vaporwave: "https://images.unsplash.com/photo-1550859492-d5da9d8e45f3?auto=format&fit=crop&w=800&q=80",
  "Studio Ghibli": "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80",
  "Long Exposure": "https://images.unsplash.com/photo-1502136969935-8d8eef54d77b?auto=format&fit=crop&w=800&q=80",
  "Poster Art": "https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=800&q=80",
  Concise: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80",
  Storytelling: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=800&q=80",
  "Data-Driven": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
  "Beginner Friendly": "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80",
  "Expert Tone": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
  Persuasive: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=80",
  "Bullet Format": "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=800&q=80",
  "Table Format": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
  Playful: "https://images.unsplash.com/photo-1513001900722-370f803f498d?auto=format&fit=crop&w=800&q=80",
  Formal: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=800&q=80",
  "Step-by-Step": "https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?auto=format&fit=crop&w=800&q=80",
  "Critique Mode": "https://images.unsplash.com/photo-1532619675605-1ede6c2ed2b0?auto=format&fit=crop&w=800&q=80",
  "SEO Focused": "https://images.unsplash.com/photo-1562577309-4932fdd64cd1?auto=format&fit=crop&w=800&q=80",
  Localized: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80",
  "Short-Form": "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80",
  "Long-Form": "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=800&q=80",
  "Q&A Style": "https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&w=800&q=80",
  Checklist: "https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?auto=format&fit=crop&w=800&q=80",
  TypeScript: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80",
  Python: "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?auto=format&fit=crop&w=800&q=80",
  "With Tests": "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80",
  Performance: "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=800&q=80",
  "Security Review": "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=800&q=80",
  Refactor: "https://images.unsplash.com/photo-1542831371-29b0f74f9713?auto=format&fit=crop&w=800&q=80",
  "Beginner Notes": "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=800&q=80",
  "Production Ready": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
  Accessibility: "https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?auto=format&fit=crop&w=800&q=80",
  "Mobile First": "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=800&q=80",
  "No Dependencies": "https://images.unsplash.com/photo-1484417894907-623942c8ee29?auto=format&fit=crop&w=800&q=80",
  Documentation: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80",
  "Migration Safe": "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?auto=format&fit=crop&w=800&q=80",
  "CLI Version": "https://images.unsplash.com/photo-1629654297299-c8506221ca97?auto=format&fit=crop&w=800&q=80",
  "Edge Cases": "https://images.unsplash.com/photo-1504639725590-34d0984388bd?auto=format&fit=crop&w=800&q=80",
  "Code Review": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80",
  "Debug Trace": "https://images.unsplash.com/photo-1607799279861-4dd421887fb3?auto=format&fit=crop&w=800&q=80",
  "Explain Only": "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=80",
};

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
 * Seed prompts are multiplied by their category-specific style variations at runtime.
 */
export function generatePrompts(basePrompts: BasePrompt[] = BASE_PROMPTS): PromptItem[] {
  const logoPreview = (seed: number, title: string, variation: string) => {
    const palette = ["#46E4DC", "#FF74A8", "#B895FF", "#F5C45E", "#70D8A5", "#6CA7FF"];
    const primary = palette[seed % palette.length];
    const secondary = palette[(seed + 3) % palette.length];
    const words = title.replace(/logo|brand|mark|visual|design/gi, "").trim().split(/\s+/).filter(Boolean);
    const monogram = (words.slice(0, 2).map((word) => word[0]).join("") || "N").toUpperCase();
    const shape = seed % 3 === 0
      ? `<circle cx="160" cy="120" r="58" fill="none" stroke="${primary}" stroke-width="10"/><path d="M130 140 160 78l30 62-30 20z" fill="${secondary}"/>`
      : seed % 3 === 1
        ? `<path d="M160 60 218 94v52l-58 34-58-34V94z" fill="none" stroke="${primary}" stroke-width="10"/><path d="m132 137 28-50 28 50-28 17z" fill="${secondary}"/>`
        : `<rect x="110" y="70" width="100" height="100" rx="25" fill="none" stroke="${primary}" stroke-width="10"/><path d="M130 145V95l30 31 30-31v50" fill="none" stroke="${secondary}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`;
    const styleName = variation.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 320 200"><rect width="320" height="200" fill="#111722"/><circle cx="25" cy="25" r="110" fill="${primary}" opacity=".1"/><circle cx="295" cy="180" r="80" fill="${secondary}" opacity=".08"/><text x="160" y="28" text-anchor="middle" fill="${primary}" font-family="Arial,sans-serif" font-size="10" letter-spacing="2">${styleName}</text><g transform="translate(0 0)">${shape}</g><text x="160" y="178" text-anchor="middle" fill="#E7EDF5" font-family="Arial,sans-serif" font-size="13" letter-spacing="2">${monogram} · BRAND MARK</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  };

  const thumbnailFor = (base: BasePrompt, variation: string, seed: number) => {
    const content = `${base.title} ${base.prompt}`;
    if (/logo|brand|identity|brand mark/i.test(content)) return logoPreview(seed, base.title, variation);

    const tagRules: [RegExp, string][] = [
      [/portrait|founder|person|people|human|character/i, "portrait, diverse, professional"],
      [/car|vehicle|automotive|sports car/i, "sports car, street, automotive"],
      [/astronaut|space|galaxy|nebula/i, "astronaut, galaxy, space"],
      [/cabin|mountain|forest|nature/i, "mountain cabin, landscape, forest"],
      [/market|street|cyberpunk|city/i, "night city, street market, neon"],
      [/headphone|product|studio|commercial/i, "product photography, studio"],
      [/code|react|typescript|python|sql|software|developer|debug/i, "developer, computer, code"],
      [/email|blog|story|writer|social|copy|seo|text/i, "writer, notebook, desk"],
    ];
    const subject = tagRules.find(([pattern]) => pattern.test(content))?.[1]
      ?? (base.category === "Images" ? "cinematic art, illustration" : base.category === "Coding" ? "computer, software, developer" : "creative writing, notebook");
    const style = variation.toLowerCase().replace(/[^a-z0-9 ]/g, " ").trim().replace(/\s+/g, ",");
    return `https://loremflickr.com/800/500/${encodeURIComponent(`${subject},${style}`)}?lock=${seed}`;
  };

  const items: PromptItem[] = [];
  basePrompts.forEach((base, baseIndex) => {
    VARIATIONS[base.category].forEach((variation, vIndex) => {
      const seed = 62000 + baseIndex * VARIATIONS[base.category].length + vIndex;
      items.push({
        ...base,
        id: `${baseIndex}-${vIndex}`,
        variation: variation.label,
        title: `${base.title} — ${variation.label}`,
        prompt: `${base.prompt} ${variation.suffix}`,
        image: thumbnailFor(base, variation.label, seed),
      });
    });
  });
  return items;
}

export const ALL_PROMPTS: PromptItem[] = generatePrompts();
