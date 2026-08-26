import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Film, Music2 } from "lucide-react";

type TabKey = "hd" | "sound";

const TABS: { key: TabKey; label: string; icon: typeof Film; url: string; sub: string }[] = [
  {
    key: "hd",
    label: "HD Video (Wan 2.2)",
    icon: Film,
    url: "https://huggingface.co",
    sub: "High-definition text-to-video generation powered by the Wan 2.2 14B model.",
  },
  {
    key: "sound",
    label: "Video with Sound (MiniMax H3)",
    icon: Music2,
    url: "https://huggingface.co",
    sub: "Generate cinematic video with synchronized audio using the MiniMax H3 Ultra Fast model.",
  },
];

const VideoGenerator = () => {
  const [active, setActive] = useState<TabKey>("hd");
  const current = TABS.find((t) => t.key === active)!;

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">AI Video Generator</h1>
            <p className="text-muted-foreground">
              Generate HD video or video with sound using free open-source models on Hugging Face.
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
                      ? "border-primary bg-primary/15 text-primary shadow-[0_0_24px_-6px_rgba(59,130,246,0.6)]"
                      : "border-border bg-secondary/30 text-muted-foreground hover:text-foreground hover:border-primary/50"
                  }`}
                >
                  <t.icon className="w-5 h-5 shrink-0" />
                  <span className="text-left leading-tight">{t.label}</span>
                </button>
              );
            })}
          </div>

          <p className="text-sm text-muted-foreground">{current.sub}</p>

          {/* Generate button */}
          <div className="glass rounded-2xl p-8 flex flex-col items-center justify-center gap-5" style={{ minHeight: "320px" }}>
            <p className="text-center text-muted-foreground max-w-md">
              Generate your video on Hugging Face. Click the button below to open the tool in a new tab.
            </p>
            <a
              href={current.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-base shadow-[0_0_24px_-6px_rgba(59,130,246,0.6)] hover:bg-primary/90 transition-all"
            >
              <Film className="w-5 h-5" />
              Generate Video
            </a>
          </div>

          <p className="text-xs text-muted-foreground">
            The tool opens on Hugging Face in a new tab. Generation happens on Hugging Face’s free compute.
          </p>
        </div>
      </div>
    </AppShell>
  );
};

export default VideoGenerator;
