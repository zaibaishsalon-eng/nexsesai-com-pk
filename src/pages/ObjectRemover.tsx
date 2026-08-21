import { useState, useRef, useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useCredits } from "@/hooks/useCredits";
import { Upload, Eraser, X, Download, Loader2, Brush, Undo2 } from "lucide-react";

const MIN_BYTES = 1 * 1024;                  // 1 KB
const MAX_BYTES = 50 * 1024 * 1024;        // 50 MB
const MASK_COLOR = "rgba(255, 0, 255, 0.55)"; // bright magenta overlay

const ObjectRemover = () => {
  const { user } = useAuth();
  const { spend, refund } = useCredits();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [brushSize, setBrushSize] = useState(40);
  const [hasMask, setHasMask] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const lastPt = useRef<{ x: number; y: number } | null>(null);
  const strokesRef = useRef<ImageData[]>([]); // history for undo

  const setupCanvas = () => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    strokesRef.current = [];
    setHasMask(false);
  };

  useEffect(() => {
    if (preview && imgRef.current?.complete) setupCanvas();
  }, [preview]);

  const pickFile = async (f: File) => {
    if (!user) return;
    if (!f.type.startsWith("image/")) { toast.error("Please choose an image"); return; }
    if (f.size < MIN_BYTES) { toast.error("Image must be at least 1 KB"); return; }
    if (f.size > MAX_BYTES) { toast.error("Image must be 50 MB or smaller"); return; }

    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    strokesRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    drawing.current = true;
    lastPt.current = getPos(e);
    drawDot(lastPt.current.x, lastPt.current.y);
    canvas.setPointerCapture(e.pointerId);
  };

  const drawDot = (x: number, y: number) => {
    const ctx = canvasRef.current!.getContext("2d")!;
    const scale = canvasRef.current!.width / (canvasRef.current!.getBoundingClientRect().width || 1);
    ctx.fillStyle = MASK_COLOR;
    ctx.beginPath();
    ctx.arc(x, y, (brushSize * scale) / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const p = getPos(e);
    const ctx = canvasRef.current!.getContext("2d")!;
    const scale = canvasRef.current!.width / (canvasRef.current!.getBoundingClientRect().width || 1);
    ctx.strokeStyle = MASK_COLOR;
    ctx.lineWidth = brushSize * scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(lastPt.current!.x, lastPt.current!.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastPt.current = p;
    setHasMask(true);
  };

  const endDraw = () => { drawing.current = false; lastPt.current = null; };

  const undo = () => {
    const prev = strokesRef.current.pop();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    if (prev) ctx.putImageData(prev, 0, 0);
    else { ctx.clearRect(0, 0, canvas.width, canvas.height); setHasMask(false); }
  };

  const clearMask = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    strokesRef.current = [];
    setHasMask(false);
  };

  const buildMaskedImage = async (): Promise<Blob | null> => {
    const img = imgRef.current;
    const mask = canvasRef.current;
    if (!img || !mask) return null;
    const out = document.createElement("canvas");
    out.width = img.naturalWidth;
    out.height = img.naturalHeight;
    const ctx = out.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    ctx.drawImage(mask, 0, 0);
    return await new Promise((res) => out.toBlob((b) => res(b), "image/png"));
  };

  const remove = async () => {
    if (!user || !preview) return;
    if (!hasMask && !prompt.trim()) {
      toast.error("Paint over the object or describe what to remove");
      return;
    }
    if (!(await spend())) return;
    setLoading(true);
    try {
      // Upload the (possibly masked) image
      const ext = "png";
      const path = `${user.id}/object-remover/${crypto.randomUUID()}.${ext}`;
      let blob: Blob | null = null;
      if (hasMask) {
        blob = await buildMaskedImage();
      } else if (file) {
        blob = file;
      }
      if (!blob) { toast.error("Could not prepare image"); setLoading(false); return; }

      const { error: upErr } = await supabase.storage.from("user-images").upload(path, blob, { contentType: "image/png" });
      if (upErr) { toast.error("Upload failed"); setLoading(false); return; }
      const { data } = await supabase.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24 * 365);
      const sourceUrl = data.signedUrl;

      const instruction = hasMask
        ? `Completely remove everything inside the bright magenta (pink) painted area in this image. Inpaint the cleared region seamlessly, matching the surrounding background, lighting, shadows, perspective and textures. Do not leave any pink color, no traces of the removed object. Keep everything outside the painted area perfectly untouched. Photorealistic, no artifacts.${prompt.trim() ? " Context: " + prompt.trim() : ""}`
        : `Remove the following object(s) from the image completely: ${prompt.trim()}. Seamlessly inpaint the area where the object was, perfectly matching the surrounding background, lighting, shadows, and texture. Keep the rest of the image untouched. Photorealistic, no artifacts, no traces of the removed object.`;

      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/edit-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ sourceUrl, prompt: instruction }),
      });
      const json = await resp.json();
      if (!resp.ok || json?.error) { await refund(); toast.error(json.error || "Failed"); return; }
      setResult(json.image_url);
      await supabase.from("generated_images").insert({
        user_id: user.id,
        image_url: json.image_url,
        prompt: hasMask ? `Brush remove${prompt.trim() ? ": " + prompt.trim() : ""}` : `Remove: ${prompt.trim()}`,
        style: "object-remover",
      });
      toast.success("Object removed");
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  const clear = () => { setFile(null); setPreview(null); setResult(null); setHasMask(false); strokesRef.current = []; };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">AI Image Object Remover</h1>
            <p className="text-muted-foreground">Upload a photo (1 KB – 50 MB), then brush over what to remove — or describe it.</p>
          </div>

          <div className="glass rounded-2xl p-6 space-y-4">
            {!preview ? (
              <label
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) pickFile(f); }}
                className={`block border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
                  dragOver ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
                }`}
              >
                <input type="file" accept="image/*" className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) pickFile(f); }} />
                <Upload className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                <p className="font-medium">Drop your photo here or click to import</p>
                <p className="text-xs text-muted-foreground mt-1">JPG / PNG / WEBP — between 1 KB and 50 MB</p>
              </label>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Brush className="w-3.5 h-3.5" /> Paint to remove
                    </p>
                    <div className="flex items-center gap-1">
                      <Button onClick={undo} size="icon" variant="ghost" className="h-7 w-7" disabled={!hasMask}>
                        <Undo2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button onClick={clearMask} size="sm" variant="ghost" className="h-7 text-xs" disabled={!hasMask}>
                        Clear mask
                      </Button>
                      <Button onClick={clear} size="icon" variant="secondary" className="h-7 w-7">
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="relative rounded-xl overflow-hidden border border-border bg-muted/30">
                    <img
                      ref={imgRef}
                      src={preview}
                      alt="source"
                      className="w-full block select-none"
                      draggable={false}
                      onLoad={setupCanvas}
                    />
                    <canvas
                      ref={canvasRef}
                      className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
                      onPointerDown={startDraw}
                      onPointerMove={moveDraw}
                      onPointerUp={endDraw}
                      onPointerCancel={endDraw}
                      onPointerLeave={endDraw}
                    />
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-20">Brush: {brushSize}px</span>
                    <Slider value={[brushSize]} onValueChange={(v) => setBrushSize(v[0])} min={5} max={150} step={1} className="flex-1" />
                  </div>
                  {file && <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024 / 1024).toFixed(1)} MB</p>}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Result</p>
                  {result ? (
                    <>
                      <img src={result} alt="result" className="w-full rounded-xl border border-border" />
                      <a href={result} download="object-removed.png">
                        <Button variant="outline" size="sm" className="mt-2 gap-2"><Download className="w-4 h-4" />Download</Button>
                      </a>
                    </>
                  ) : (
                    <div className="aspect-square rounded-xl border border-dashed border-border flex items-center justify-center text-muted-foreground text-sm">
                      {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Result appears here"}
                    </div>
                  )}
                </div>
              </div>
            )}

            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Optional: describe what to remove (used if you don't paint a mask) — e.g. 'the person in the red jacket'"
              rows={2}
              maxLength={1000}
            />

            <Button
              onClick={remove}
              disabled={!preview || (!hasMask && !prompt.trim()) || loading}
              className="w-full bg-gradient-primary text-primary-foreground border-0 gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eraser className="w-4 h-4" />}
              {loading ? "Removing object…" : "Remove object"}
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default ObjectRemover;
