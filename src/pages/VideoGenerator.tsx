import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Film, Music2, Sparkles, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";

type TabKey = "hd" | "sound";

const TABS: { key: TabKey; label: string; icon: typeof Film; url: string; sub: string }[] = [
  {
    key: "hd",
    label: "HD Video (Wan 2.2)",
    icon: Film,
    url: "https://upsampler-wan-2-2-14b-text-to-video.hf.space",
    sub: "High-definition text-to-video generation powered by the Wan 2.2 14B model.",
  },
  {
    key: "sound",
    label: "Video with Sound (MiniMax H3)",
    icon: Music2,
    url: "https://mrfakename-minimax-h3-ultra-fast.hf.space",
    sub: "Generate cinematic video with synchronized audio using the MiniMax H3 Ultra Fast model.",
  },
];

const VideoGenerator = () => {
  const [active, setActive] = useState<TabKey>("hd");
  const [prompt, setPrompt] = useState("");
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const current = TABS.find((t) => t.key === active)!;

  const target = `${current.url}/?__theme=dark${prompt.trim() ? `#prompt=${encodeURIComponent(prompt.trim())}` : ""}`;

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({ title: "Prompt required", description: "Describe the video you want to generate.", variant: "destructive" });
      return;
    }
    try {
      await navigator.clipboard.writeText(prompt.trim());
      toast({ title: "Prompt copied", description: "Paste it into the generator that just opened." });
    } catch {
      /* clipboard not available */
    }
    setLoaded(false);
    setOpen(true);
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">AI Video Generator</h1>
            <p className="text-muted-foreground">
              Write your prompt, pick a model, and generate video without leaving Nexses.
            </p>
          </div>

          {/* Tabs */}
          <div className="flex flex-col sm:flex-row gap-2">
            {TABS.map((t) => {
              const isActive = t.key === active;
              return (
                <button
                  key={t.key}
                  onClick={() => setActive(t.key)}
                  className={`flex items-center gap-3 px-5 py-3 rounded-xl border text-sm font-medium transition-all w-full sm:w-auto ${
                    isActive
                      ? "border-primary bg-primary/15 text-primary shadow-[0_0_24px_-6px_hsl(var(--primary)/0.6)]"
                      : "border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:border-primary/50"
                  }`}
                >
                  <t.icon className="w-5 h-5 shrink-0" />
                  <span className="text-left leading-tight">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Prompt box */}
          <div className="glass rounded-2xl p-5 md:p-6 space-y-4">
            <p className="text-sm text-muted-foreground">{current.sub}</p>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A neon-lit cyberpunk city at night, camera flying over rain-soaked streets, cinematic lighting..."
              className="min-h-[140px] resize-none bg-background/40 border-border focus-visible:ring-primary"
              maxLength={1000}
            />
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">{prompt.length}/1000 characters</span>
              <Button
                onClick={handleGenerate}
                className="bg-gradient-primary text-primary-foreground border-0 hover:opacity-90 gap-2"
              >
                <Sparkles className="w-4 h-4" /> Generate Video
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Generator modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-6xl w-[95vw] p-0 overflow-hidden glass-strong">
          <DialogHeader className="px-5 py-4 border-b border-border">
            <DialogTitle className="flex items-center gap-2 text-base">
              <current.icon className="w-4 h-4 text-primary" /> {current.label}
            </DialogTitle>
          </DialogHeader>
          <div className="relative w-full bg-background/60" style={{ height: "70vh" }}>
            {!loaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <p className="text-sm">Loading generator...</p>
              </div>
            )}
            <iframe
              key={`${current.key}-${open}`}
              src={target}
              title={current.label}
              onLoad={() => setLoaded(true)}
              allow="camera; microphone; clipboard-read; clipboard-write; fullscreen"
              className="absolute inset-0 w-full h-full border-0"
            />
          </div>
          <div className="px-5 py-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              Your prompt was copied — paste it in the generator and start rendering.
            </p>
            <a
              href={target}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline inline-flex items-center gap-1.5"
            >
              Open in new tab <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default VideoGenerator;
