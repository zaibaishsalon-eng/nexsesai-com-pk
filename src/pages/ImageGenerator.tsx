import { useRef, useState } from "react";
import { Sparkles, Loader2, Download, Wand2, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getAdminKey } from "@/lib/modelUsage";
import { PromptEnhancer, EnhancingOverlay } from "@/components/PromptEnhancer";

const RATIOS = [
  { value: "1:1", label: "Square (1:1)", width: 1024, height: 1024 },
  { value: "16:9", label: "Wide (16:9)", width: 1280, height: 720 },
  { value: "9:16", label: "Portrait (9:16)", width: 720, height: 1280 },
];

const STYLES = [
  "None",
  "Photorealistic",
  "Cinematic",
  "Digital art",
  "Anime",
  "3D render",
  "Watercolour",
  "Neon cyberpunk",
];

const buildImageUrl = (prompt: string, width: number, height: number, seed: number) =>
  `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
  `?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;

const loadImage = (url: string) =>
  new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Image generation failed. Try again."));
    img.src = url;
  });

const ImageGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [ratio, setRatio] = useState("1:1");
  const [style, setStyle] = useState("None");
  const [loading, setLoading] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [gallery, setGallery] = useState<string[]>([]);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const inFlight = useRef(false);

  const generate = async () => {
    if (inFlight.current) return;
    if (!prompt.trim()) { toast.error("Describe the image you want first."); return; }

    inFlight.current = true;
    setLoading(true);
    try {
      const { data: quota, error: qErr } = await supabase.functions.invoke("image-quota", { body: { adminKey: getAdminKey() } });
      if (qErr || !quota?.ok) {
        if (quota?.code === "daily_limit" || quota?.code === "monthly_limit") setUpgradeOpen(true);
        throw new Error(quota?.error ?? "Could not check your image limit.");
      }
      const fullPrompt = style === "None"
        ? prompt.trim()
        : `${prompt.trim()}. Style: ${style}, highly detailed, professional quality.`;
      const size = RATIOS.find((r) => r.value === ratio)!;
      const url = buildImageUrl(fullPrompt, size.width, size.height, Math.floor(Math.random() * 1_000_000));
      await loadImage(url);
      setGallery((g) => [url, ...g]);
      toast.success("Image ready");
      window.dispatchEvent(new Event("nexses-usage-updated"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Image generation failed.");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">
              Image Generator
            </h1>
            <p className="text-muted-foreground">
              Free and unlimited image generation — no key, no limits.
            </p>
          </div>

          <div className="glass rounded-2xl p-5 md:p-7 space-y-5">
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

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Aspect ratio</label>
                <Select value={ratio} onValueChange={setRatio}>
                  <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RATIOS.map((r) => (
                      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Style</label>
                <Select value={style} onValueChange={setStyle}>
                  <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STYLES.map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={generate}
              disabled={loading}
              className="w-full h-12 bg-gradient-primary text-primary-foreground border-0 font-medium"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating…</>
              ) : (
                <><Sparkles className="w-4 h-4 mr-2" /> Generate Image (free)</>
              )}
            </Button>
          </div>

          {loading && (
            <div className="glass rounded-2xl h-64 flex flex-col items-center justify-center gap-3 animate-pulse-slow">
              <Wand2 className="w-8 h-8 text-primary" />
              <p className="text-sm text-muted-foreground">Painting your image…</p>
            </div>
          )}

          {gallery.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2">
              {gallery.map((url, i) => (
                <div key={url} className="glass rounded-2xl p-3 space-y-3">
                  <img
                    src={url}
                    alt={`Generated image ${i + 1}`}
                    loading="lazy"
                    className="w-full rounded-xl"
                  />
                  <a href={url} download={`nexses-image-${i + 1}.png`} target="_blank" rel="noreferrer" className="block">
                    <Button variant="secondary" size="sm" className="w-full">
                      <Download className="w-4 h-4 mr-2" /> Download
                    </Button>
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent className="glass">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Lock className="w-4 h-4" /> Image limit reached</DialogTitle>
            <DialogDescription>
              You've used all your image generations for this period. Pro includes unlimited chat and 500 images per month — or add your own API key in Settings for unlimited use.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setUpgradeOpen(false)}>Maybe later</Button>
            <Button asChild className="bg-gradient-primary text-primary-foreground border-0"><Link to="/pricing">View Pricing</Link></Button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default ImageGenerator;
