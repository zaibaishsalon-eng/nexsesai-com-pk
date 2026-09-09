import { useMemo, useState } from "react";
import { LibraryBig, Copy, Check } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Category = "Images" | "Text" | "Coding";
type Model = "ChatGPT" | "Gemini" | "Midjourney" | "Flux";

interface PromptItem {
  title: string;
  prompt: string;
  category: Category;
  model: Model;
  image: string;
}

const MODEL_STYLES: Record<Model, string> = {
  ChatGPT: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  Gemini: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Midjourney: "bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/30",
  Flux: "bg-amber-500/15 text-amber-400 border-amber-500/30",
};

const CATEGORY_STYLES: Record<Category, string> = {
  Images: "bg-primary/15 text-primary border-primary/30",
  Text: "bg-accent/15 text-accent border-accent/30",
  Coding: "bg-secondary text-secondary-foreground border-border",
};

const PROMPTS: PromptItem[] = [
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

const CATEGORIES: (Category | "All")[] = ["All", "Images", "Text", "Coding"];
const MODELS: (Model | "All")[] = ["All", "ChatGPT", "Gemini", "Midjourney", "Flux"];

const PromptLibrary = () => {
  const [category, setCategory] = useState<Category | "All">("All");
  const [model, setModel] = useState<Model | "All">("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      PROMPTS.filter(
        (p) =>
          (category === "All" || p.category === category) &&
          (model === "All" || p.model === model)
      ),
    [category, model]
  );

  const copyPrompt = async (item: PromptItem) => {
    try {
      await navigator.clipboard.writeText(item.prompt);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = item.prompt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiedId(item.title);
    toast.success("Prompt copied to clipboard");
    setTimeout(() => setCopiedId(null), 1800);
  };

  const FilterButton = ({
    active,
    onClick,
    children,
  }: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <button
      onClick={onClick}
      className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${
        active
          ? "bg-gradient-primary text-primary-foreground border-transparent shadow-glow"
          : "glass text-muted-foreground hover:text-foreground hover:border-primary/40"
      }`}
    >
      {children}
    </button>
  );

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient flex items-center gap-3">
              <LibraryBig className="w-8 h-8 text-primary" /> AI Prompt Library
            </h1>
            <p className="text-muted-foreground">
              Hand-picked prompts for images, text, and coding — copy and use them anywhere.
            </p>
          </div>

          {/* Filter bar */}
          <div className="glass rounded-2xl p-4 md:p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs uppercase tracking-wider text-muted-foreground mr-1">Category</span>
              {CATEGORIES.map((c) => (
                <FilterButton key={c} active={category === c} onClick={() => setCategory(c)}>
                  {c}
                </FilterButton>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs uppercase tracking-wider text-muted-foreground mr-1">AI Model</span>
              {MODELS.map((m) => (
                <FilterButton key={m} active={model === m} onClick={() => setModel(m)}>
                  {m}
                </FilterButton>
              ))}
            </div>
          </div>

          {filtered.length === 0 && (
            <div className="glass rounded-2xl p-10 text-center text-muted-foreground">
              No prompts match these filters yet.
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.title}
                className="glass rounded-2xl overflow-hidden group transition-all duration-300 hover:-translate-y-1.5 hover:shadow-glow hover:border-primary/40 animate-fade-in-up"
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                  <span
                    className={`absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-full border backdrop-blur-md ${MODEL_STYLES[item.model]}`}
                  >
                    {item.model}
                  </span>
                  <span
                    className={`absolute top-3 right-3 text-[11px] font-medium px-2.5 py-1 rounded-full border backdrop-blur-md ${CATEGORY_STYLES[item.category]}`}
                  >
                    {item.category}
                  </span>
                </div>
                <div className="p-4 space-y-3">
                  <h3 className="font-display font-semibold">{item.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {item.prompt}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full group-hover:bg-gradient-primary group-hover:text-primary-foreground group-hover:border-0 transition-all"
                    onClick={() => copyPrompt(item)}
                  >
                    {copiedId === item.title ? (
                      <><Check className="w-4 h-4 mr-2" /> Copied!</>
                    ) : (
                      <><Copy className="w-4 h-4 mr-2" /> Copy Prompt</>
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default PromptLibrary;
