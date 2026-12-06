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
  const escapeXml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const thumbnailFor = (base: BasePrompt, variation: string, seed: number) => {
    const palette = [
      ["#101B30", "#203A59", "#45D9D0", "#9A7BFF", "#FF79A8"],
      ["#17202C", "#324254", "#F4C56A", "#75D99F", "#73AFFF"],
      ["#20152D", "#49304E", "#F47F78", "#6BD4E8", "#E7A8F5"],
      ["#132B2A", "#28504A", "#87DAA5", "#F1C96D", "#77C7F5"],
      ["#28201A", "#514034", "#F5A66C", "#D885B7", "#8EBCF5"],
      ["#1A2138", "#39466B", "#81A9FF", "#B890FF", "#70DEC7"],
    ];
    const [background, deep, accent, secondary, highlight] = palette[seed % palette.length];
    const content = `${base.title} ${base.prompt}`;
    const logo = /logo|brand|identity|brand mark/i.test(content);
    const portrait = /portrait|founder|person|people|human|character/i.test(content);
    const title = escapeXml(base.title.slice(0, 44));
    const style = escapeXml(variation.toUpperCase());
    const initials = (base.title.replace(/logo|brand|mark|visual|design/gi, "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("") || "N").toUpperCase();
    const skin = ["#DFA77E", "#A96849", "#F0C3A0", "#80543F", "#C98D69", "#E4B68D"][seed % 6];
    const hair = ["#24202A", "#6B392C", "#B57B3A", "#D8D5D0", "#523A31", "#252D3A"][Math.floor(seed / 2) % 6];
    const jacket = [accent, secondary, highlight, "#546A92"][Math.floor(seed / 3) % 4];
    const motif = Array.from({ length: 7 }, (_, index) => {
      const x = 70 + ((seed * 29 + index * 97) % 660);
      const y = 62 + ((seed * 17 + index * 53) % 260);
      const radius = 2 + ((seed + index) % 5);
      return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${index % 2 ? secondary : highlight}" opacity=".58"/>`;
    }).join("");

    let subject = "";
    if (logo) {
      const mark = seed % 3 === 0
        ? `<circle cx="400" cy="250" r="105" fill="none" stroke="${accent}" stroke-width="18"/><path d="M350 285 400 155l50 130-50 35z" fill="${secondary}"/>`
        : seed % 3 === 1
          ? `<path d="m400 135 116 67v96l-116 67-116-67v-96z" fill="none" stroke="${accent}" stroke-width="18"/><path d="m345 275 55-95 55 95-55 34z" fill="${secondary}"/>`
          : `<rect x="305" y="155" width="190" height="190" rx="45" fill="none" stroke="${accent}" stroke-width="18"/><path d="M345 290V205l55 50 55-50v85" fill="none" stroke="${secondary}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`;
      subject = `<circle cx="400" cy="242" r="165" fill="${accent}" opacity=".08"/>${mark}<text x="400" y="405" text-anchor="middle" fill="#F2F4FA" font-family="Arial,sans-serif" font-size="28" letter-spacing="6">${escapeXml(initials)} · BRAND</text>`;
    } else if (portrait) {
      const glasses = seed % 2 === 0 ? `<path d="M350 215h36m28 0h36" stroke="${deep}" stroke-width="8" stroke-linecap="round"/>` : "";
      subject = `<path d="M245 455q12-125 155-125t155 125v45H245z" fill="${jacket}"/><rect x="365" y="280" width="70" height="78" rx="25" fill="${skin}"/><ellipse cx="400" cy="218" rx="96" ry="116" fill="${skin}"/><path d="M302 221q-18-125 98-133 121 8 100 139-22-70-65-84-50 57-132 50z" fill="${hair}"/><ellipse cx="365" cy="224" rx="7" ry="10" fill="#25232A"/><ellipse cx="435" cy="224" rx="7" ry="10" fill="#25232A"/>${glasses}<path d="M378 278q22 15 44 0" fill="none" stroke="#8B4F46" stroke-width="6" stroke-linecap="round"/><circle cx="290" cy="250" r="16" fill="${secondary}" opacity=".7"/><circle cx="515" cy="176" r="24" fill="${accent}" opacity=".6"/>`;
    } else if (/car|vehicle|automotive|sports car/i.test(content)) {
      subject = `<path d="M105 325 162 300l75-98q22-26 57-26h174q30 0 52 24l72 99 54 28v73H105z" fill="${accent}"/><path d="m265 207-65 86h117v-97h-25q-16 0-27 11zm76-11v97h211l-66-78q-11-19-35-19z" fill="${deep}"/><circle cx="248" cy="390" r="48" fill="#121720" stroke="${highlight}" stroke-width="13"/><circle cx="545" cy="390" r="48" fill="#121720" stroke="${highlight}" stroke-width="13"/><path d="M110 445h580" stroke="${secondary}" stroke-width="8" stroke-dasharray="30 22" opacity=".8"/>`;
    } else if (/astronaut|space|galaxy|nebula/i.test(content)) {
      subject = `<circle cx="590" cy="175" r="98" fill="${secondary}" opacity=".75"/><circle cx="590" cy="175" r="72" fill="${highlight}" opacity=".45"/><circle cx="590" cy="175" r="43" fill="${background}" opacity=".8"/><circle cx="400" cy="260" r="102" fill="${deep}" stroke="${accent}" stroke-width="16"/><path d="M343 355q57-68 114 0l44 100H299z" fill="${accent}"/><ellipse cx="400" cy="252" rx="58" ry="66" fill="${highlight}"/><ellipse cx="400" cy="253" rx="42" ry="47" fill="${deep}"/><path d="M377 260q24-18 48 0" stroke="${secondary}" stroke-width="12" stroke-linecap="round"/>`;
    } else if (/cabin|mountain|forest|nature/i.test(content)) {
      subject = `<path d="M70 420 252 185l105 126 116-172 257 281z" fill="${deep}"/><path d="m252 185 44 53-47-10-43 26zM473 139l58 99-59-22-52 23z" fill="${highlight}" opacity=".8"/><path d="m315 375 86-75 87 75v92H315z" fill="${accent}"/><path d="m295 382 106-94 108 94" fill="none" stroke="${secondary}" stroke-width="22" stroke-linejoin="round"/><rect x="375" y="405" width="42" height="62" fill="${background}"/><circle cx="580" cy="300" r="32" fill="${highlight}" opacity=".8"/>`;
    } else if (/market|street|cyberpunk|city/i.test(content)) {
      subject = `<path d="M70 475V235h120v240M215 475V155h150v320M385 475V205h115v270M520 475V115h205v360" fill="${deep}" stroke="${secondary}" stroke-width="8"/><rect x="250" y="205" width="82" height="34" rx="8" fill="${accent}"/><rect x="565" y="170" width="116" height="42" rx="8" fill="${highlight}"/><rect x="110" y="287" width="44" height="54" fill="${highlight}"/><rect x="260" y="285" width="52" height="88" fill="${secondary}"/><path d="M170 420h50m194-82h62m87-59h73" stroke="${accent}" stroke-width="12" stroke-linecap="round"/>`;
    } else if (base.category === "Coding") {
      subject = `<rect x="135" y="120" width="530" height="320" rx="24" fill="#10141F" stroke="${accent}" stroke-width="14"/><rect x="157" y="145" width="486" height="260" rx="10" fill="${deep}"/><circle cx="185" cy="170" r="7" fill="${highlight}"/><circle cx="210" cy="170" r="7" fill="${secondary}"/><circle cx="235" cy="170" r="7" fill="${accent}"/>${Array.from({ length: 6 }, (_, index) => `<rect x="190" y="210" width="${130 + ((seed + index * 37) % 250)}" height="10" rx="5" y="${210 + index * 28}" fill="${[accent, secondary, highlight][(seed + index) % 3]}" opacity=".${7 + index % 3}"/>`).join("")}<path d="M315 455h170m-135-16v24m100-24v24" stroke="${accent}" stroke-width="12" stroke-linecap="round"/>`;
    } else if (base.category === "Text") {
      subject = `<rect x="205" y="95" width="390" height="360" rx="20" fill="#F0E8D8" transform="rotate(-4 400 275)"/><rect x="244" y="145" width="220" height="22" rx="10" fill="${accent}" transform="rotate(-4 400 275)"/>${Array.from({ length: 6 }, (_, index) => `<path d="M250 ${205 + index * 34}h${280 + (seed + index * 19) % 80}" stroke="${index === 2 ? secondary : "#A6A3A0"}" stroke-width="10" stroke-linecap="round"/>`).join("")}<path d="M515 145 635 255l-65 72-120-110z" fill="${secondary}"/><path d="m524 164 83 77" stroke="${highlight}" stroke-width="15"/>`;
    } else {
      subject = `<circle cx="400" cy="245" r="154" fill="${deep}" stroke="${accent}" stroke-width="8"/><path d="M270 310q130-190 260 0-130 120-260 0z" fill="${secondary}"/><circle cx="400" cy="265" r="60" fill="${highlight}"/><path d="M315 355h170" stroke="${accent}" stroke-width="14" stroke-linecap="round"/>`;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="g${seed}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${background}"/><stop offset="1" stop-color="${deep}"/></linearGradient><radialGradient id="r${seed}"><stop offset="0" stop-color="${accent}" stop-opacity=".36"/><stop offset="1" stop-color="${background}" stop-opacity="0"/></radialGradient></defs><rect width="800" height="500" fill="url(#g${seed})"/><rect width="800" height="500" fill="url(#r${seed})"/>${motif}${subject}<text x="30" y="42" fill="${highlight}" font-family="Arial,sans-serif" font-size="15" letter-spacing="3">${style}</text><text x="770" y="476" text-anchor="end" fill="#E7EDF5" opacity=".8" font-family="Arial,sans-serif" font-size="13">${title} · ${seed}</text></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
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
