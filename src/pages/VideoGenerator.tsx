import { useRef, useState } from "react";
import { Film, Sparkles, Loader2, Download, ExternalLink, Music2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useCredits } from "@/hooks/useCredits";
import { toast } from "sonner";

const MODELS = [
  {
    value: "wan-turbo",
    label: "Wan 2.2 Turbo",
    hint: "Fast, reliable clips — the default choice.",
  },
  {
    value: "ltx-fast",
    label: "LTX-Video-Fast (long)",
    hint: "Builds a longer video from two parts played back to back.",
  },
  {
    value: "cogvideox-5b",
    label: "HunyuanVideo (Cinematic)",
    hint: "Higher quality backup — slower to finish.",
  },
] as const;


const SPACES = [
  { label: "HD Video (Wan 2.2)", icon: Film, url: "https://upsampler-wan-2-2-14b-text-to-video.hf.space" },
  { label: "Video with Sound (MiniMax H3)", icon: Music2, url: "https://mrfakename-minimax-h3-ultra-fast.hf.space" },
];

const VideoGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState<string>("wan-turbo");
  const [loading, setLoading] = useState(false);
  const [clips, setClips] = useState<string[]>([]);
  const [clipIndex, setClipIndex] = useState(0);
  const inFlight = useRef(false);
  const { spend, refund } = useCredits();

  const selected = MODELS.find((m) => m.value === model)!;

  const generate = async () => {
    if (inFlight.current) return;
    if (!prompt.trim()) { toast.error("Describe the video you want first."); return; }
    if (!(await spend(1))) return;

    inFlight.current = true;
    setLoading(true);
    setClips([]);
    setClipIndex(0);
    try {
      const { data, error } = await supabase.functions.invoke("generate-video", {
        body: { prompt: prompt.trim(), model, duration: 5 },
      });
      if (error) throw new Error(error.message);
      if (data?.clips?.length) {
        setClips(data.clips);
        if (data.error) toast.warning(data.error);
        else toast.success(`Video ready with ${data.model}`);
      } else {
        await refund(1);
        toast.error(data?.error ?? "Video generation failed.");
      }
    } catch (e) {
      await refund(1);
      toast.error(e instanceof Error ? e.message : "Video generation failed.");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">
              AI Video Generator
            </h1>
            <p className="text-muted-foreground">
              Choose a model, describe your scene, and generate a video.
            </p>
          </div>

          <div className="glass rounded-2xl p-5 md:p-7 space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium">Model</label>
              <Select value={model} onValueChange={setModel}>
                <SelectTrigger className="h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODELS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{selected.hint}</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Prompt</label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A neon-lit city street at night, slow camera push forward, cinematic"
                rows={4}
                maxLength={1500}
              />
            </div>

            <Button
              onClick={generate}
              disabled={loading}
              className="w-full h-12 bg-gradient-primary text-primary-foreground border-0 font-medium"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating…</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" /> Generate Video (1 credit)</>
              )}
            </Button>
          </div>

          {clips.length > 0 && (
            <div className="glass rounded-2xl p-5 md:p-7 space-y-4">
              <video
                key={clips[clipIndex]}
                src={clips[clipIndex]}
                autoPlay
                controls
                playsInline
                onEnded={() => setClipIndex((i) => (i + 1 < clips.length ? i + 1 : i))}
                className="w-full rounded-xl bg-black"
              />
              {clips.length > 1 && (
                <p className="text-xs text-muted-foreground text-center">
                  Part {clipIndex + 1} of {clips.length} — parts play one after another for the full 15 seconds.
                </p>
              )}
              <div className="flex flex-wrap gap-3 justify-center">
                {clips.map((c, i) => (
                  <a key={c} href={c} download={`nexses-video-${i + 1}.mp4`}>
                    <Button variant="secondary" size="sm">
                      <Download className="w-4 h-4 mr-2" />
                      Download{clips.length > 1 ? ` part ${i + 1}` : ""}
                    </Button>
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {SPACES.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group glass rounded-2xl p-5 flex items-center gap-3 transition-all hover:border-primary/60"
              >
                <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/15 text-primary">
                  <s.icon className="w-5 h-5" />
                </span>
                <span className="flex-1 text-sm font-medium">{s.label}</span>
                <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default VideoGenerator;
