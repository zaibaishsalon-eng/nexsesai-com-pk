import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { ArrowDownToLine, FileImage, ImagePlus, Loader2, ShieldCheck, Upload } from "lucide-react";
import {
  compressPhotoFile,
  formatBytes,
  isValidPhotoSize,
  MAX_PHOTO_BYTES,
  MIN_PHOTO_BYTES,
  type CompressionQuality,
} from "@/lib/photoProcessing";

const MAX_MB = MAX_PHOTO_BYTES / (1024 * 1024);
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const LEVELS: CompressionQuality[] = ["low", "medium", "high"];

const PhotoCompress = () => {
  const [file, setFile] = useState<File | null>(null);
  const [qualityIndex, setQualityIndex] = useState(1);
  const [compressedUrl, setCompressedUrl] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progressLabel, setProgressLabel] = useState("Compressing in your browser…");
  const [errorText, setErrorText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);
  const compressedUrlRef = useRef<string | null>(null);

  useEffect(() => () => {
    requestId.current++;
    if (compressedUrlRef.current) URL.revokeObjectURL(compressedUrlRef.current);
  }, []);

  const replaceCompressedUrl = (url: string | null) => {
    if (compressedUrlRef.current) URL.revokeObjectURL(compressedUrlRef.current);
    compressedUrlRef.current = url;
    setCompressedUrl(url);
  };

  const compress = async (selected: File, level: CompressionQuality, replaceFile = false) => {
    requestId.current++;
    const activeRequest = requestId.current;
    setLoading(true);
    setErrorText(null);
    setProgressLabel("Preparing image…");
    if (replaceFile) {
      setFile(selected);
      setCompressedSize(null);
      replaceCompressedUrl(null);
    }
    try {
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
      if (requestId.current !== activeRequest) return;
      setProgressLabel("Reducing file size…");
      const result = await compressPhotoFile(selected, level);
      if (requestId.current !== activeRequest) return;
      replaceCompressedUrl(URL.createObjectURL(result.blob));
      setCompressedSize(result.blob.size);
    } catch (error) {
      if (requestId.current === activeRequest) {
        const message = error instanceof Error ? error.message : "Could not compress this photo";
        setErrorText(message);
        toast.error(message);
      }
    } finally {
      if (requestId.current === activeRequest) setLoading(false);
    }
  };

  const selectFile = (selected: File) => {
    if (!ACCEPTED_TYPES.includes(selected.type)) {
      toast.error("Choose a JPG, PNG, WEBP, or AVIF photo");
      return;
    }
    if (!isValidPhotoSize(selected.size)) {
      toast.error(`Photo size must be between ${formatBytes(MIN_PHOTO_BYTES)} and ${MAX_MB} MB`);
      return;
    }
    void compress(selected, LEVELS[qualityIndex] ?? "medium", true);
  };

  const changeQuality = (value: number[]) => {
    const nextIndex = value[0] ?? 1;
    setQualityIndex(nextIndex);
    if (file) void compress(file, LEVELS[nextIndex] ?? "medium");
  };

  const reduction = file && compressedSize !== null && file.size > 0
    ? Math.max(0, Math.round((1 - compressedSize / file.size) * 100))
    : null;

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent"><FileImage className="h-6 w-6" /></div>
            <div>
              <h1 className="font-display text-3xl font-bold md:text-4xl">Photo Compress</h1>
              <p className="mt-1 text-muted-foreground">Make image files smaller without uploading them anywhere.</p>
            </div>
          </div>

          <div className="glass-strong space-y-6 rounded-xl p-4 md:p-6">
            {!file ? (
              <label
                onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(false);
                  const dropped = event.dataTransfer.files?.[0];
                  if (dropped) selectFile(dropped);
                }}
                className={`flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors ${dragOver ? "border-primary bg-primary/10" : "border-border hover:border-primary/60"}`}
              >
                <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(",")} className="hidden"
                  onChange={(event) => {
                    const selected = event.target.files?.[0];
                    if (selected) selectFile(selected);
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
              <>
                <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(",")} className="hidden"
                  onChange={(event) => {
                    const selected = event.target.files?.[0];
                    if (selected) selectFile(selected);
                    event.target.value = "";
                  }} />
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">JPEG output · {file.type.split("/")[1]?.toUpperCase() ?? "Image"} source</p>
                  </div>
                  <Button variant="ghost" onClick={() => inputRef.current?.click()}>Choose another</Button>
                </div>

                <div className="space-y-3 rounded-lg border border-border/70 bg-secondary/20 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <label className="font-medium" htmlFor="compress-quality">Compression quality</label>
                    <span className="rounded-md bg-primary/15 px-2 py-1 text-xs font-medium capitalize text-primary">{LEVELS[qualityIndex]}</span>
                  </div>
                  <Slider id="compress-quality" aria-label="Compression quality" min={0} max={2} step={1} value={[qualityIndex]} onValueChange={changeQuality} />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Low · smallest file</span><span>Medium</span><span>High · best detail</span>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                  <div className="rounded-lg border border-border bg-secondary/30 p-4">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Original</p>
                    <p className="mt-1 font-display text-2xl font-semibold">{formatBytes(file.size)}</p>
                  </div>
                  <span className="hidden text-xl text-muted-foreground sm:block" aria-hidden>→</span>
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Compressed</p>
                    <p className="mt-1 font-display text-2xl font-semibold">{compressedSize === null ? "—" : formatBytes(compressedSize)}</p>
                    {reduction !== null && <p className="mt-1 text-sm text-primary">{reduction}% smaller</p>}
                  </div>
                </div>

                {loading && (
                  <div className="flex items-center gap-3 rounded-lg bg-secondary/30 px-4 py-3 text-sm text-muted-foreground" role="status">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" /> {progressLabel}
                  </div>
                )}
                {errorText && <p className="text-sm text-destructive">{errorText}</p>}
                {compressedUrl && !loading && (
                  <a href={compressedUrl} download={`${file.name.replace(/\.[^.]+$/, "")}-compressed.jpg`} className="block">
                    <Button className="w-full gap-2 bg-gradient-primary text-primary-foreground sm:w-auto">
                      <ArrowDownToLine className="h-4 w-4" /> Download compressed photo
                    </Button>
                  </a>
                )}
              </>
            )}
          </div>
          <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5 text-accent" /> Files stay on this device. No uploads or server processing.</p>
        </div>
      </div>
    </AppShell>
  );
};

export default PhotoCompress;