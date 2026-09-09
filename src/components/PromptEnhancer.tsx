import { useState } from "react";
import { Wand2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/** Built-in dummy examples mapped to cinematic enhancements. */
const EXAMPLES: Record<string, string> = {
  "a red car":
    "A sleek, cinematic red sports car driving through a futuristic neon-lit city at night, reflective wet asphalt, volumetric fog, 8k resolution, highly detailed, photorealistic",
  "a cat":
    "An elegant fluffy cat sitting on a velvet cushion in a sunlit vintage library, golden hour lighting, soft bokeh background, ultra-detailed fur texture, professional photography, 8k",
  "a house":
    "A modern minimalist glass house on a cliffside overlooking the ocean at sunset, warm interior lighting, dramatic clouds, architectural masterpiece, ultra-realistic, 8k resolution",
};

const GENERIC_ADDONS =
  ", cinematic lighting, ultra-detailed, professional quality, sharp focus, vibrant colors, 8k resolution";

export const enhancePrompt = (raw: string): string => {
  const text = raw.trim();
  const key = text.toLowerCase().replace(/[.!]+$/, "");
  if (EXAMPLES[key]) return EXAMPLES[key];
  const capitalized = text.charAt(0).toUpperCase() + text.slice(1);
  return `${capitalized.replace(/[.!]+$/, "")}${GENERIC_ADDONS}`;
};

interface Props {
  value: string;
  onEnhance: (enhanced: string) => void;
  onEnhancingChange?: (enhancing: boolean) => void;
  disabled?: boolean;
}

/** Magic Wand button — bottom-right of a prompt input. */
export const PromptEnhancer = ({ value, onEnhance, onEnhancingChange, disabled }: Props) => {
  const [enhancing, setEnhancing] = useState(false);

  const enhance = () => {
    if (!value.trim() || enhancing || disabled) return;
    setEnhancing(true);
    onEnhancingChange?.(true);
    const enhanced = enhancePrompt(value);
    // Simulate AI processing, then "type" the result smoothly.
    setTimeout(() => {
      let i = 0;
      const step = Math.max(2, Math.ceil(enhanced.length / 60));
      const tick = () => {
        i = Math.min(enhanced.length, i + step);
        onEnhance(enhanced.slice(0, i));
        if (i < enhanced.length) {
          setTimeout(tick, 16);
        } else {
          setEnhancing(false);
          onEnhancingChange?.(false);
        }
      };
      tick();
    }, 1200);
  };

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="absolute bottom-2 right-2">
            <span
              className={`absolute -inset-1 rounded-full bg-gradient-primary opacity-0 blur-md transition-opacity duration-500 ${
                enhancing ? "opacity-70 animate-pulse" : ""
              }`}
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={enhance}
              disabled={!value.trim() || enhancing || disabled}
              className="relative h-8 w-8 rounded-full border border-border/60 bg-background/60 backdrop-blur-sm hover:border-primary/60 hover:text-primary transition-all duration-300 hover:scale-110"
            >
              {enhancing ? (
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              ) : (
                <Wand2 className="w-4 h-4" />
              )}
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="glass-strong text-xs">
          Enhance Prompt with AI
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

/** Neon gradient shimmer overlay shown over the input while enhancing. */
export const EnhancingOverlay = () => (
  <div className="pointer-events-none absolute inset-0 rounded-md overflow-hidden">
    <div className="absolute inset-0 animate-shimmer" />
    <span className="absolute top-2 left-3 w-1.5 h-1.5 rounded-full bg-primary animate-float" />
    <span className="absolute top-4 right-8 w-1 h-1 rounded-full bg-accent animate-float" style={{ animationDelay: "0.6s" }} />
    <span className="absolute bottom-3 left-1/3 w-1 h-1 rounded-full bg-primary/70 animate-float" style={{ animationDelay: "1.2s" }} />
  </div>
);
