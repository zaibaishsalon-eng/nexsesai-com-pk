import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCredits } from "@/hooks/useCredits";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { Upload, X, Download, Loader2, Video as VideoIcon, Sparkles, Key } from "lucide-react";

const MAX_BYTES = 20 * 1024 * 1024;

const IDEAS = [
  "A neon-lit city street at night, camera slowly flying forward through the rain",
  "Golden hour drone shot over rolling desert dunes, cinematic",
  "A cup of coffee steaming on a wooden table, soft morning light, gentle zoom",
];

// Each render is a 4s, 6s or 10s clip; longer videos are built from continuous clips.
// cost = Nexses daily credits charged for that length.
const LENGTHS = [
  { label: "4 sec", total: 4, clip: 4, clips: 1, cost: 1 },
  { label: "6 sec", total: 6, clip: 6, clips: 1, cost: 1 },
  { label: "10 sec", total: 10, clip: 10, clips: 1, cost: 2 },
  { label: "20 sec", total: 20, clip: 10, clips: 2, cost: 3 },
];



const VideoGenerator = () => {
  const { user } = useAuth();
  const { spend, credits, refund } = useCredits();

  const [prompt, setPrompt] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [lengthIdx, setLengthIdx] = useState(1);
  const [clips, setClips] = useState<string[]>([]);
  const [playing, setPlaying] = useState(0);
  const [ownKey, setOwnKey] = useState<boolean | null>(null);
  const cancelled = useRef(false);
  const busy = useRef(false);

  useEffect(() => () => { cancelled.current = true; }, []);

  useEffect(() => {
    if (!user) return;
    supabase.functions.invoke("get-replicate-token-status").then(({ data }) => {
      setOwnKey(!!data?.hasToken);
    }).catch(() => setOwnKey(false));
  }, [user]);


  const callFn = async (payload: Record<string, unknown>) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return { ok: false, data: { error: "Please sign in again." } };

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-video`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });
      const text = await resp.text();
      let data: Record<string, unknown> = {};
      try {
        data = text ? JSON.parse(text) as Record<string, unknown> : {};
      } catch {
        data = { error: "The video service returned an invalid response." };
      }
      return { ok: resp.ok && !data.error, data };
    } catch {
      return { ok: false, data: { error: "Could not reach the video service. Please try again." } };
    }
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

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  // Renders one clip and resolves with its URL (or null on failure).
  const renderClip = async (
    clipPrompt: string,
    duration: number,
    firstFrame: string | null,
    label: string,
  ): Promise<string | null> => {
    // Hugging Face returns the finished clip in one request; the gateway path is async.
    let started: { ok: boolean; data: any } | null = null;
    for (let attempt = 0; attempt < 30; attempt++) {
      if (cancelled.current) return null;
      setStatusText(`${label} — rendering…`);
      const res = await callFn({ prompt: clipPrompt, imageUrl: firstFrame, duration });
      if (res.ok && res.data?.video_url) return res.data.video_url as string;
      if (res.ok && res.data?.predictionId) { started = res; break; }
      const msg = String(res.data?.error ?? "");
      if (res.data?.retryable || /already has .* videos generating|rate limit/i.test(msg)) {
        setStatusText("Waiting for a free video slot…");
        await sleep(10000);
        continue;
      }
      if (res.data?.outOfWorkspaceCredits || res.data?.errorCode === 402 || /not enough credits/i.test(msg)) {
        toast.error("The shared AI balance cannot cover this render. Your Nexses credits will be refunded.");
        return null;
      }
      toast.error(msg || "Could not start generation");
      return null;
    }
    if (!started) { toast.error("Video service is busy. Please try again shortly."); return null; }
    const data = started.data;
    for (let i = 0; i < 240; i++) {
      if (cancelled.current) return null;
      await sleep(5000);
      const { data: s } = await callFn({ action: "status", predictionId: data.predictionId });
      if (s?.status === "succeeded" && s.video_url) return s.video_url as string;
      if (s?.status === "failed" || s?.status === "canceled") {
        toast.error("Video generation failed");
        return null;
      }
      setStatusText(`${label} — ${s?.status === "processing" ? "rendering" : "queued"}…`);
    }
    toast.error("Generation timed out");
    return null;
  };

  const generate = async () => {
    if (!prompt.trim() || !user || busy.current || loading) return;
    busy.current = true;
    const preset = LENGTHS[lengthIdx];

    // Check + charge the credit cost for this length before generating.
    if (credits !== null && credits < preset.cost) {
      toast.error(`This ${preset.total}s video costs ${preset.cost} credits — you have ${credits}.`);
    }
    if (!(await spend(preset.cost))) { busy.current = false; return; }

    cancelled.current = false;
    setLoading(true);
    setClips([]);
    setPlaying(0);
    setStatusText("Starting…");

    const base = prompt.trim();
    const done: string[] = [];
    for (let n = 0; n < preset.clips; n++) {
      const label = preset.clips > 1 ? `Part ${n + 1}/${preset.clips}` : "Rendering";
      const clipPrompt = n === 0 ? base : `${base}. Continue the same scene seamlessly, part ${n + 1}, matching style, lighting and camera motion.`;
      const url = await renderClip(clipPrompt, preset.clip, n === 0 ? imageUrl : null, label);
      if (!url) {
        // Nothing was delivered — give the charged credits back.
        await refund(preset.cost);
        setLoading(false); setStatusText(""); busy.current = false; return;
      }

      done.push(url);
      setClips([...done]);
    }

    setLoading(false);
    setStatusText("");
    busy.current = false;
    toast.success(`Your ${preset.total}s video is ready`);
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">AI Video Generator</h1>
            <p className="text-muted-foreground">Turn text — or a single photo — into cinematic AI video, up to 20 seconds.</p>
          </div>

          {ownKey !== null && (
            <div className={`rounded-xl border px-4 py-3 text-sm flex flex-wrap items-center gap-x-2 gap-y-1 ${
              ownKey ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-amber-500/30 bg-amber-500/10 text-amber-300"
            }`}>
              <Key className="w-4 h-4" />
              {ownKey ? (
                <span>Video provider: <strong>your own Replicate API key</strong> — renders are billed to your Replicate account, not the shared Nexses balance.</span>
              ) : (
                <span>
                  Video provider: <strong>shared Nexses AI balance</strong> (limited daily quota — this is why renders can fail with “not enough credits”).
                  Add your own Replicate API key in <Link to="/settings" className="underline font-semibold">Settings</Link> for unlimited renders.
                </span>
              )}
            </div>
          )}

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
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Length</p>
                  <div className="flex gap-2">
                    {LENGTHS.map((l, idx) => (
                      <button key={l.label} onClick={() => setLengthIdx(idx)} disabled={loading}
                        className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                          idx === lengthIdx ? "border-primary text-primary bg-primary/10" : "border-border text-muted-foreground hover:text-foreground"
                        }`}>
                        {l.label} · {l.cost} {l.cost === 1 ? "credit" : "credits"}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Credits are deducted when you start a render — 6 sec = 1, 10 sec = 2, 20 sec = 3.
                    {credits !== null && ` You have ${credits}.`} 20 sec renders as two continuous 10 sec parts.
                  </p>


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
                {clips.length > 0 ? (
                  <>
                    <video
                      key={clips[playing]}
                      src={clips[playing]}
                      controls
                      autoPlay
                      onEnded={() => { if (playing < clips.length - 1) setPlaying(playing + 1); }}
                      className="w-full aspect-video rounded-xl border border-border bg-black"
                    />
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {clips.length > 1 && clips.map((_, i) => (
                        <Button key={i} size="sm" variant={i === playing ? "default" : "outline"} onClick={() => setPlaying(i)}>
                          Part {i + 1}
                        </Button>
                      ))}
                      {clips.map((c, i) => (
                        <a key={c} href={c} download={`nexses-video-${i + 1}.mp4`} target="_blank" rel="noreferrer">
                          <Button variant="outline" size="sm" className="gap-2">
                            <Download className="w-4 h-4" />{clips.length > 1 ? `Part ${i + 1}` : "Download"}
                          </Button>
                        </a>
                      ))}
                    </div>
                    {loading && (
                      <p className="text-xs text-muted-foreground mt-2 flex items-center gap-2">
                        <Loader2 className="w-3 h-3 animate-spin" />{statusText}
                      </p>
                    )}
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
              {loading ? statusText || "Generating…" : `Generate ${LENGTHS[lengthIdx].label} video`}
            </Button>

            <p className="text-xs text-muted-foreground">
              With a Replicate API token (Settings → Replicate API) videos render on your own account with no shared quota; without one they use the limited shared Nexses AI balance.{" "}
              <Link to="/settings" className="text-primary underline">Configure provider</Link>. Each clip usually takes 1–3 minutes.

            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default VideoGenerator;
