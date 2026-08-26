import { Film, Music2, ExternalLink, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";

const LINKS = [
  {
    key: "wan",
    label: "HD Video (Wan 2.2)",
    icon: Film,
    url: "https://upsampler-wan-2-2-14b-text-to-video.hf.space",
    sub: "High-definition text-to-video generation powered by the Wan 2.2 14B model.",
  },
  {
    key: "minimax",
    label: "Video with Sound (MiniMax H3)",
    icon: Music2,
    url: "https://mrfakename-minimax-h3-ultra-fast.hf.space",
    sub: "Generate cinematic video with synchronized audio using the MiniMax H3 Ultra Fast model.",
  },
];

const VideoGenerator = () => {
  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">
              AI Video Generator
            </h1>
            <p className="text-muted-foreground">
              Pick a model below to open the generator on Hugging Face in a new tab.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {LINKS.map((t) => (
              <a
                key={t.key}
                href={t.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group glass rounded-2xl p-6 md:p-8 flex flex-col items-start gap-4 transition-all hover:border-primary/60 hover:shadow-[0_0_36px_-10px_hsl(var(--primary)/0.7)]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center w-12 h-12 rounded-xl bg-primary/15 text-primary">
                    <t.icon className="w-6 h-6" />
                  </span>
                  <h2 className="font-display text-xl font-semibold">{t.label}</h2>
                </div>
                <p className="text-sm text-muted-foreground">{t.sub}</p>
                <span className="mt-auto inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-primary text-primary-foreground font-medium border-0 group-hover:opacity-90 transition-opacity">
                  <Sparkles className="w-4 h-4" /> Open Generator <ExternalLink className="w-4 h-4" />
                </span>
              </a>
            ))}
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Generators open on Hugging Face Spaces in a new tab. The Nexses credit balance
            is not used for these external tools.
          </p>
        </div>
      </div>
    </AppShell>
  );
};

export default VideoGenerator;
