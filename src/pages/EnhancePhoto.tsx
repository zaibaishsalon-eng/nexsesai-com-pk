import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { Download, ImagePlus, Loader2, Sparkles, Upload, WandSparkles } from "lucide-react";
import {
  enhancePhotoFile,
  formatBytes,
  isValidPhotoSize,
  MAX_PHOTO_BYTES,
  MIN_PHOTO_BYTES,
} from "@/lib/photoProcessing";

const MAX_MB = MAX_PHOTO_BYTES / (1024 * 1024);
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

const EnhancePhoto = () => {
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [enhancedUrl, setEnhancedUrl] = useState<string | null>(null);
  const [enhancedSize, setEnhancedSize] = useState<number | null>(null);
  const [comparison, setComparison] = useState(50);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  useEffect(() => () => {
    requestId.current++;
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    if (enhancedUrl) URL.revokeObjectURL(enhancedUrl);
  }, [originalUrl, enhancedUrl]);

  const processFile = async (selected: File) => {
    if (!ACCEPTED_TYPES.includes(selected.type)) {
      toast.error("Choose a JPG, PNG, WEBP, or AVIF photo");
      return;
    }
    if (!isValidPhotoSize(selected.size)) {
      toast.error(`Photo size must be between ${formatBytes(MIN_PHOTO_BYTES)} and ${MAX_MB} MB`);
      return;
    }
    requestId.current++;
    const activeRequest = requestId.current;
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    if (enhancedUrl) URL.revokeObjectURL(enhancedUrl);
    setFile(selected);
    setOriginalUrl(URL.createObjectURL(selected));
    setEnhancedUrl(null);
    setEnhancedSize(null);
    setComparison(50);
    setLoading(true);
    try {
      const { blob } = await enhancePhotoFile(selected);
      if (requestId.current !== activeRequest) return;
      setEnhancedUrl(URL.createObjectURL(blob));
      setEnhancedSize(blob.size);
      toast.success("Photo enhanced in your browser");
    } catch (error) {
      if (requestId.current === activeRequest) {
        toast.error(error instanceof Error ? error.message : "Could not enhance this photo");
      }
    } finally {
      if (requestId.current === activeRequest) setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <WandSparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold md:text-4xl">Enhance Photo</h1>
              <p className="mt-1 text-muted-foreground">Sharpen details, balance contrast, and soften image noise on your device.</p>
            </div>
          </div>

          <div className="glass-strong space-y-5 rounded-xl p-4 md:p-6">
            {!originalUrl ? (
              <label
                onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(false);
                  const dropped = event.dataTransfer.files?.[0];
                  if (dropped) void processFile(dropped);
                }}
                className={`flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors ${dragOver ? "border-primary bg-primary/10" : "border-border hover:border-primary/60"}`}
              >
                <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(",")} className="hidden"
                  onChange={(event) => {
                    const selected = event.target.files?.[0];
                    if (selected) void processFile(selected);
                    event.target.value = "";
                  }} />
                <ImagePlus className="mb-4 h-10 w-10 text-primary" />
                <span className="text-lg font-medium">Drop a photo here or choose a file</span>
                <span className="mt-2 text-sm text-muted-foreground">JPG, PNG, WEBP or AVIF · 1 KB to {MAX_MB} MB</span>
                <Button type="button" className="mt-5 gap-2 bg-gradient-primary text-primary-foreground" onClick={(event) => { event.preventDefault(); inputRef.current?.click(); }}>
                  <Upload className="h-4 w-4" /> Choose photo
                </Button>
              </label>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{file?.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Original {file ? formatBytes(file.size) : ""}
                      {enhancedSize !== null ? ` · Enhanced ${formatBytes(enhancedSize)}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {enhancedUrl && (
                      <a href={enhancedUrl} download={`${file?.name.replace(/\.[^.]+$/, "") || "photo"}-enhanced.jpg`}>
                        <Button variant="outline" className="gap-2"><Download className="h-4 w-4" /> Download</Button>
                      </a>
                    )}
                    <Button variant="ghost" onClick={() => inputRef.current?.click()}>Choose another</Button>
                  </div>
                </div>

                <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(",")} className="hidden"
                  onChange={(event) => {
                    const selected = event.target.files?.[0];
                    if (selected) void processFile(selected);
                    event.target.value = "";
                  }} />

                <div className="relative mx-auto aspect-[4/3] w-full max-w-3xl overflow-hidden rounded-lg border border-border bg-secondary/40">
                  {originalUrl && <img src={originalUrl} alt="Original photo" className="absolute inset-0 h-full w-full object-contain" />}
                  {enhancedUrl && (
                    <img src={enhancedUrl} alt="Enhanced photo" className="absolute inset-0 h-full w-full object-contain"
                      style={{ clipPath: `inset(0 ${100 - comparison}% 0 0)` }} />
                  )}
                  {enhancedUrl && (
                    <div className="pointer-events-none absolute inset-y-0 z-10 w-px bg-foreground shadow-[0_0_12px_hsl(var(--foreground)/0.6)]"
                      style={{ left: `${comparison}%` }} />
                  )}
                  <span className="absolute left-3 top-3 z-20 rounded-md bg-background/80 px-2 py-1 text-xs font-medium backdrop-blur">Before</span>
                  <span className="absolute right-3 top-3 z-20 rounded-md bg-background/80 px-2 py-1 text-xs font-medium backdrop-blur">After</span>
                  {loading && (
                    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-background/70 backdrop-blur-sm">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      <span className="text-sm font-medium">Enhancing locally…</span>
                    </div>
                  )}
                  {!loading && !enhancedUrl && <div className="absolute inset-0 z-20 grid place-items-center text-sm text-muted-foreground">Choose a photo to compare</div>}
                </div>

                {enhancedUrl && (
                  <div className="mx-auto flex max-w-3xl items-center gap-4">
                    <span className="text-xs text-muted-foreground">Before</span>
                    <Slider aria-label="Before and after comparison" min={0} max={100} step={1} value={[comparison]} onValueChange={(value) => setComparison(value[0] ?? 50)} />
                    <span className="text-xs text-muted-foreground">After</span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-border/60 pt-4">
                  <p className="flex items-center gap-2 text-xs text-muted-foreground"><Sparkles className="h-3.5 w-3.5 text-primary" /> Private browser processing</p>
                  {loading && <span className="text-xs text-muted-foreground">Large photos may take a moment</span>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default EnhancePhoto;