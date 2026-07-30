import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCredits } from "@/hooks/useCredits";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { Upload, X, Download, Loader2, Video as VideoIcon, Sparkles } from "lucide-react";

const MAX_BYTES = 20 * 1024 * 1024;

const IDEAS = [
  "A neon-lit city street at night, camera slowly flying forward through the rain",
  "Golden hour drone shot over rolling desert dunes, cinematic",
  "A cup of coffee steaming on a wooden table, soft morning light, gentle zoom",
];

const VideoGenerator = () => {
  const { user } = useAuth();
  const { spend } = useCredits();

  const [prompt, setPrompt] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => () => { if (pollRef.current) window.clearInterval(pollRef.current); }, []);

  const callFn = async (payload: Record<string, unknown>) => {
    const { data: { session } } = await supabase.auth.getSession();
    const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-video`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${session?.access_token}`,
      },
      body: JSON.stringify(payload),
    });
    return { ok: resp.ok, data: await resp.json() };
  };

  const pickFile = async (f: File) => {
    if (!user) return;
    if (!f.type.startsWith("image/")) { toast.error("Please choose an image"); return; }
    if (f.size > MAX_BYTES) { toast.error("Image must be 20 MB or smaller"); return; }
    setPreview(URL.createObjectURL(f));
    setImageUrl(null);
    const ext = f.name.split(".").pop() || "jpg";
    const path = `${user.id}/video-source/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("user-images").upload(path, f, { contentType: f.type });
    if (error) { toast.error("Upload failed"); return; }
    const { data } = await supabase.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24 * 365);
    setImageUrl(data?.signedUrl ?? null);
  };

  const startPolling = (predictionId: string) => {
    pollRef.current = window.setInterval(async () => {
      const { data } = await callFn({ action: "status", predictionId });
      if (data?.status === "succeeded" && data.video_url) {
        if (pollRef.current) window.clearInterval(pollRef.current);
        setVideoUrl(data.video_url);
        setLoading(false);
        setStatusText("");
        toast.success("Your video is ready");
      } else if (data?.status === "failed" || data?.status === "canceled") {
        if (pollRef.current) window.clearInterval(pollRef.current);
        setLoading(false);
        setStatusText("");
        toast.error("Video generation failed");
      } else {
        setStatusText(data?.status === "processing" ? "Rendering your video…" : "Queued…");
      }
    }, 5000);
  };

  const generate = async () => {
    if (!prompt.trim() || !user) return;
    if (!(await spend())) return;
    setLoading(true);
    setVideoUrl(null);
    setStatusText("Starting…");
    const { ok, data } = await callFn({ prompt: prompt.trim(), imageUrl });
    if (!ok || !data?.predictionId) {
      setLoading(false);
      setStatusText("");
      toast.error(data?.error || "Could not start generation");
      return;
    }
    startPolling(data.predictionId);
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">AI Video Generator</h1>
            <p className="text-muted-foreground">Turn text — or a single photo — into a short cinematic AI video.</p>
          </div>

          <div className="glass rounded-2xl p-6 space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Describe your video</p>
                  <Textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="A cinematic shot of a lion walking through tall golden grass at sunset…"
                    rows={5}
                    maxLength={1500}
                  />
                  <div className="flex flex-wrap gap-2 mt-2">
                    {IDEAS.map((i) => (
                      <button key={i} onClick={() => setPrompt(i)}
                        className="text-xs px-2 py-1 rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors">
                        {i.slice(0, 34)}…
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Starting image (optional)</p>
                  {preview ? (
                    <div className="relative">
                      <img src={preview} alt="Starting frame for the AI video" className="w-full aspect-video object-cover rounded-xl border border-border" />
                      <Button onClick={() => { setPreview(null); setImageUrl(null); }} size="icon" variant="secondary" className="absolute top-2 right-2">
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ) : (
                    <label
                      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) pickFile(f); }}
                      className={`block aspect-video border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
                        dragging ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
                      }`}
                    >
                      <input type="file" accept="image/*" className="hidden"
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) pickFile(f); }} />
                      <Upload className="w-7 h-7 mb-2 text-muted-foreground" />
                      <p className="text-sm font-medium">Drop or click to add a first frame</p>
                      <p className="text-xs text-muted-foreground mt-1">Up to 20 MB — leave empty for text-to-video</p>
                    </label>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Result</p>
                {videoUrl ? (
                  <>
                    <video src={videoUrl} controls className="w-full aspect-video rounded-xl border border-border bg-black" />
                    <a href={videoUrl} download="nexses-video.mp4" target="_blank" rel="noreferrer">
                      <Button variant="outline" size="sm" className="mt-2 gap-2"><Download className="w-4 h-4" />Download</Button>
                    </a>
                  </>
                ) : (
                  <div className="aspect-video rounded-xl border border-dashed border-border flex flex-col items-center justify-center gap-2 text-muted-foreground text-sm">
                    {loading ? (<><Loader2 className="w-6 h-6 animate-spin" />{statusText || "Working…"}</>) : (<><VideoIcon className="w-6 h-6" />Your video appears here</>)}
                  </div>
                )}
              </div>
            </div>

            <Button onClick={generate} disabled={!prompt.trim() || loading}
              className="w-full bg-gradient-primary text-primary-foreground border-0 gap-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? statusText || "Generating…" : "Generate video"}
            </Button>

            <p className="text-xs text-muted-foreground">
              Videos render on Replicate using your own API token — add it in{" "}
              <Link to="/settings" className="text-primary underline">Settings</Link>. Generation usually takes 1–3 minutes.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default VideoGenerator;
