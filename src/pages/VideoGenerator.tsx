import { useRef, useState } from "react";
import { Film, Sparkles, Loader2, Download, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PromptEnhancer, EnhancingOverlay } from "@/components/PromptEnhancer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const LENGTHS = [
  { value: "5", label: "5 Seconds", frames: 8 },
  { value: "10", label: "10 Seconds", frames: 14 },
  { value: "15", label: "15 Seconds", frames: 20 },
] as const;

const MODELS = [
  {
    value: "default",
    label: "Pollinations Default (Fast)",
    model: "flux",
    style: "",
  },
  {
    value: "animatediff",
    label: "AnimateDiff Tech",
    model: "flux",
    style: "Smooth animated motion style, vivid colours, stylised tech animation look, crisp linework.",
  },
  {
    value: "cinematic",
    label: "Futuristic Cinematic",
    model: "flux",
    style: "Futuristic cinematic look, anamorphic lens, dramatic volumetric lighting, film grain, ultra detailed.",
  },
] as const;

const SPACES = [
  { label: "HD Video (Wan 2.2)", icon: Film, url: "https://upsampler-wan-2-2-14b-text-to-video.hf.space" },
];

const W = 1280;
const H = 720;

const frameUrl = (prompt: string, seed: number, model: string) =>
  `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
  `?width=${W}&height=${H}&seed=${seed}&nologo=true&model=${model}&t=${Date.now()}`;

const loadFrame = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => reject(new Error("timeout")), 45000);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); reject(new Error("frame failed")); };
    img.src = url;
  });

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));


const VideoGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [enhancing, setEnhancing] = useState(false);
  const [length, setLength] = useState<string>("5");
  const [modelId, setModelId] = useState<string>("default");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const inFlight = useRef(false);

  const selected = LENGTHS.find((l) => l.value === length)!;
  const model = MODELS.find((m) => m.value === modelId)!;


  const renderVideo = async (images: HTMLImageElement[], seconds: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

    const done = new Promise<string>((resolve) => {
      recorder.onstop = () => resolve(URL.createObjectURL(new Blob(chunks, { type: "video/webm" })));
    });

    recorder.start();
    const total = seconds * 1000;
    const per = total / images.length;
    const start = performance.now();

    await new Promise<void>((resolve) => {
      const draw = () => {
        const t = performance.now() - start;
        if (t >= total) { resolve(); return; }
        const idx = Math.min(images.length - 1, Math.floor(t / per));
        const local = (t - idx * per) / per;
        const zoom = 1 + local * 0.06;
        const dw = W * zoom;
        const dh = H * zoom;
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.drawImage(images[idx], (W - dw) / 2, (H - dh) / 2, dw, dh);
        if (local > 0.75 && idx + 1 < images.length) {
          ctx.globalAlpha = (local - 0.75) / 0.25;
          ctx.drawImage(images[idx + 1], 0, 0, W, H);
          ctx.globalAlpha = 1;
        }
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    });

    recorder.stop();
    return done;
  };

  const fetchFrame = async (p: string, seed: number, sceneNo: number, total: number) => {
    for (let attempt = 0; attempt <= 3; attempt++) {
      try {
        return await loadFrame(frameUrl(p, seed + attempt * 977, model.model));
      } catch {
        if (attempt === 3) throw new Error("Servers are busy right now. Please press Generate again.");
        setProgress(`Servers are busy, retrying scene ${sceneNo} of ${total}…`);
        await wait(2500 * (attempt + 1));
      }
    }
    throw new Error("Servers are busy right now. Please press Generate again.");
  };

  const generate = async () => {
    if (inFlight.current) return;
    if (!prompt.trim()) { toast.error("Describe the video you want first."); return; }

    inFlight.current = true;
    setLoading(true);
    setVideoUrl(null);
    try {
      const base = prompt.trim();
      const seed = Math.floor(Math.random() * 1_000_000);
      const n = selected.frames;
      const images: HTMLImageElement[] = [];
      for (let i = 0; i < n; i++) {
        setProgress(`Generating scene ${i + 1} of ${n}…`);
        const p = `${base}. ${model.style} Cinematic film still, shot ${i + 1} of ${n} of one continuous moving scene, same subject, same lighting and camera style, motion progressing smoothly.`;
        images.push(await fetchFrame(p, seed + i * 13, i + 1, n));
      }
      setProgress("Putting your video together…");
      const url = await renderVideo(images, Number(length));
      setVideoUrl(url);
      toast.success("Video ready");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Video generation failed.");
    } finally {
      inFlight.current = false;
      setProgress("");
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
              Free and unlimited — describe your scene and get a video, no key needed.
            </p>
          </div>

          <div className="glass rounded-2xl p-5 md:p-7 space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select AI Video Model</label>
              <Select value={modelId} onValueChange={setModelId}>
                <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MODELS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Duration</label>
              <Select value={length} onValueChange={setLength}>
                <SelectTrigger className="h-12"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LENGTHS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Longer videos build more scenes, so they take a little more time.
              </p>
            </div>

            <div className="space-y-2">

              <label className="text-sm font-medium">Prompt</label>
              <div className="relative">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder='Try "a red car", "a cat" or "a house", then tap the wand'
                  rows={4}
                  maxLength={1500}
                  className="pr-12 glass"
                />
                {enhancing && <EnhancingOverlay />}
                <PromptEnhancer
                  value={prompt}
                  onEnhance={setPrompt}
                  onEnhancingChange={setEnhancing}
                  disabled={loading}
                />
              </div>
            </div>

            <Button
              onClick={generate}
              disabled={loading}
              className="w-full h-12 bg-gradient-primary text-primary-foreground border-0 font-medium"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {progress || "Generating…"}</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" /> Generate Video (free)</>
              )}
            </Button>
          </div>

          {videoUrl && (
            <div className="glass rounded-2xl p-5 md:p-7 space-y-4">
              <video
                key={videoUrl}
                src={videoUrl}
                autoPlay
                loop
                controls
                playsInline
                className="w-full rounded-xl bg-black"
              />
              <div className="flex justify-center">
                <a href={videoUrl} download="nexses-video.webm">
                  <Button variant="secondary" size="sm">
                    <Download className="w-4 h-4 mr-2" /> Download video
                  </Button>
                </a>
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
