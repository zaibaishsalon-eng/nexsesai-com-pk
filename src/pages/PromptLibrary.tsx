import { useMemo, useState } from "react";
import { LibraryBig, Copy, Check } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  ALL_PROMPTS,
  CATEGORIES,
  CATEGORY_STYLES,
  MODELS,
  MODEL_STYLES,
  MODEL_PILL_ACTIVE,
  type PromptCategory as Category,
  type PromptItem,
  type PromptModel as Model,
} from "@/data/staticPrompts";

const PromptLibrary = () => {
  const [category, setCategory] = useState<Category | "All">("All");
  const [model, setModel] = useState<Model | "All">("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      ALL_PROMPTS.filter(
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
    setCopiedId(item.id);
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
              {ALL_PROMPTS.length}+ prompts for images, text, and coding — showing {filtered.length}.
            </p>
          </div>

          {/* Filter bar */}
          <div className="glass rounded-2xl p-4 md:p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs uppercase tracking-wider text-muted-foreground mr-1">AI Model</span>
              {MODELS.map((m) => (
                <button
                  key={m}
                  onClick={() => setModel(m)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all duration-200 ${
                    model === m
                      ? m === "All"
                        ? "bg-gradient-primary text-primary-foreground border-transparent shadow-glow"
                        : MODEL_PILL_ACTIVE[m]
                      : "glass text-muted-foreground hover:text-foreground hover:border-primary/40"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/50">
              <span className="text-xs uppercase tracking-wider text-muted-foreground mr-1 mt-3">Category</span>
              <div className="flex flex-wrap items-center gap-2 mt-3">
                {CATEGORIES.map((c) => (
                  <FilterButton key={c} active={category === c} onClick={() => setCategory(c)}>
                    {c}
                  </FilterButton>
                ))}
              </div>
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
                key={item.id}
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
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-semibold">{item.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${MODEL_STYLES[item.model]}`}
                    >
                      Generated by {item.model}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full border border-border text-muted-foreground">
                      {item.variation}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {item.prompt}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full group-hover:bg-gradient-primary group-hover:text-primary-foreground group-hover:border-0 transition-all"
                    onClick={() => copyPrompt(item)}
                  >
                    {copiedId === item.id ? (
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
