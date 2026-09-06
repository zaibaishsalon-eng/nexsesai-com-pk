import { useRef, useState } from "react";
import { Sparkles, Loader2, Download, Wand2 } from "lucide-react";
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
import { HfTokenDialog, useHfTokenStatus } from "@/components/HfTokenDialog";
import { toast } from "sonner";


const RATIOS = [
  { value: "1:1", label: "Square (1:1)" },
  { value: "16:9", label: "Wide (16:9)" },
  { value: "9:16", label: "Portrait (9:16)" },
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

const ImageGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [ratio, setRatio] = useState("1:1");
  const [style, setStyle] = useState("None");
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState<string[]>([]);
  const [tokenOpen, setTokenOpen] = useState(false);
  const inFlight = useRef(false);
  const { spend, refund } = useCredits();
  const { status, reload } = useHfTokenStatus();

  const generate = async () => {
    if (inFlight.current) return;
    if (!prompt.trim()) { toast.error("Describe the image you want first."); return; }
    if (!status.hasToken) { setTokenOpen(true); toast.error("Add your Hugging Face token first."); return; }
    if (!(await spend(1))) return;

    inFlight.current = true;
    setLoading(true);
    try {
      const fullPrompt = style === "None"
        ? prompt.trim()
        : `${prompt.trim()}. Style: ${style}, highly detailed, professional quality.`;
      const { data, error } = await supabase.functions.invoke("flux-image", {
        body: { prompt: fullPrompt, ratio },
      });
      if (error) throw new Error(error.message);
      if (data?.image_url) {
        setGallery((g) => [data.image_url, ...g]);
        toast.success("Image ready");
      } else {
        await refund(1);
        if (data?.needsToken) setTokenOpen(true);
        toast.error(data?.error ?? "Image generation failed.");
      }
    } catch (e) {
      await refund(1);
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
              Lightning-fast, high-quality images powered by FLUX.1 schnell.
            </p>
          </div>

          <div className="glass rounded-2xl p-5 md:p-7 space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium">Prompt</label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A snow leopard on a mountain ridge at sunrise, ultra sharp detail"
                rows={4}
                maxLength={1500}
              />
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
                <><Sparkles className="w-4 h-4 mr-2" /> Generate Image (1 credit)</>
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
                  <a href={url} download={`nexses-image-${i + 1}.png`} className="block">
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
    </AppShell>
  );
};

export default ImageGenerator;
