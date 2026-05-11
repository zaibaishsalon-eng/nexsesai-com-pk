import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Sparkles, Download, Video as VideoIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface Vid {
  id: string;
  prompt: string;
  aspect_ratio: string | null;
  duration: number | null;
  video_url: string | null;
  status: string;
  prediction_id: string | null;
  error: string | null;
}

const aspectRatios = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"];
const durations = [5, 10];

const Videos = () => {
  const { user } = useAuth();
  const [prompt, setPrompt] = useState("");
  const [aspect, setAspect] = useState("16:9");
  const [duration, setDuration] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [gallery, setGallery] = useState<Vid[]>([]);
  const pollers = useRef<Record<string, number>>({});

  useEffect(() => {
    load();
    return () => {
      Object.values(pollers.current).forEach((id) => clearInterval(id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // resume polling for any pending video
    gallery.forEach((v) => {
      if ((v.status === "pending" || v.status === "starting" || v.status === "processing") && v.prediction_id && !pollers.current[v.id]) {
        startPolling(v.id, v.prediction_id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gallery.length]);

  const load = async () => {
    const { data } = await supabase
      .from("generated_videos")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(40);
    setGallery((data ?? []) as Vid[]);
  };

  const startPolling = (rowId: string, predictionId: string) => {
    const intId = window.setInterval(async () => {
      try {
        const { data, error } = await supabase.functions.invoke("generate-video", {
          body: { action: "status", prediction_id: predictionId },
        });
        if (error) throw error;
        const status = (data as any)?.status;
        const url = (data as any)?.video_url;
        const err = (data as any)?.error;

        if (status === "succeeded" && url) {
          await supabase.from("generated_videos").update({ status: "succeeded", video_url: url }).eq("id", rowId);
          clearInterval(intId);
          delete pollers.current[rowId];
          toast.success("Video ready!");
          load();
        } else if (status === "failed" || status === "canceled") {
          await supabase.from("generated_videos").update({ status: "failed", error: err || "Generation failed" }).eq("id", rowId);
          clearInterval(intId);
          delete pollers.current[rowId];
          toast.error("Video generation failed");
          load();
        }
      } catch (e) {
        console.error("poll error", e);
      }
    }, 5000);
    pollers.current[rowId] = intId;
  };

  const generate = async () => {
    const p = prompt.trim();
    if (!p || !user) return;
    if (p.length > 1000) {
      toast.error("Prompt too long");
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-video", {
        body: { prompt: p, aspect_ratio: aspect, duration },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const predictionId = (data as any).prediction_id as string;

      const { data: row, error: insErr } = await supabase
        .from("generated_videos")
        .insert({
          user_id: user.id,
          prompt: p,
          aspect_ratio: aspect,
          duration,
          prediction_id: predictionId,
          status: "processing",
        })
        .select()
        .single();
      if (insErr) throw insErr;

      toast.success("Video queued — generating…");
      setPrompt("");
      await load();
      if (row) startPolling(row.id, predictionId);
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally {
      setSubmitting(false);
    }
  };

  const download = async (v: Vid) => {
    if (!v.video_url) return;
    try {
      const r = await fetch(v.video_url);
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nexses-${v.id}.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.open(v.video_url, "_blank");
    }
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 space-y-8">
          <div className="space-y-2">
            <h1 className="font-display text-3xl md:text-4xl font-bold">AI Video Studio</h1>
            <p className="text-muted-foreground">Type a scene. Nexses brings it to life.</p>
          </div>

          <div className="glass-strong rounded-2xl p-5 space-y-4">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A cinematic drone shot flying over neon Tokyo at night, rain on the streets…"
              rows={3}
              className="bg-secondary/50 resize-none"
            />
            <div className="flex flex-col sm:flex-row gap-3">
              <Select value={aspect} onValueChange={setAspect}>
                <SelectTrigger className="bg-secondary/50 sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {aspectRatios.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={String(duration)} onValueChange={(v) => setDuration(Number(v))}>
                <SelectTrigger className="bg-secondary/50 sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {durations.map((d) => (
                    <SelectItem key={d} value={String(d)}>
                      {d}s
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={generate}
                disabled={submitting || !prompt.trim()}
                className="bg-gradient-primary text-primary-foreground border-0 glow flex-1 sm:flex-none"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Queueing…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate
                  </>
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Videos take ~30–120 seconds to render. Feel free to keep working — they'll appear below when ready.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold mb-4">Gallery</h2>
            {gallery.length === 0 ? (
              <div className="glass rounded-2xl p-12 text-center">
                <VideoIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">Your generated videos will appear here</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {gallery.map((v) => (
                  <div key={v.id} className="rounded-2xl overflow-hidden glass animate-fade-in-up">
                    {v.status === "succeeded" && v.video_url ? (
                      <video src={v.video_url} controls className="w-full aspect-video bg-black" />
                    ) : v.status === "failed" ? (
                      <div className="aspect-video flex items-center justify-center bg-secondary/40 text-sm text-destructive p-4 text-center">
                        {v.error || "Generation failed"}
                      </div>
                    ) : (
                      <div className="aspect-video flex flex-col items-center justify-center bg-secondary/40 gap-2 animate-shimmer">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        <p className="text-xs text-muted-foreground">Rendering your scene…</p>
                      </div>
                    )}
                    <div className="p-4 flex items-start justify-between gap-3">
                      <p className="text-sm line-clamp-2 flex-1">{v.prompt}</p>
                      {v.status === "succeeded" && v.video_url && (
                        <Button size="sm" variant="outline" onClick={() => download(v)} className="glass shrink-0">
                          <Download className="w-3 h-3 mr-1" />
                          MP4
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default Videos;
