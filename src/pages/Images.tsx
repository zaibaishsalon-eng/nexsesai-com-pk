import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getAdminKey } from "@/lib/modelUsage";
import { Loader2, Sparkles, Download, ImageIcon, Upload, Wand2, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCredits } from "@/hooks/useCredits";

const styles = [
  { value: "default", label: "Default" },
  { value: "photorealistic", label: "Photorealistic" },
  { value: "cinematic", label: "Cinematic" },
  { value: "anime", label: "Anime" },
  { value: "3D render", label: "3D Render" },
  { value: "watercolor", label: "Watercolor" },
  { value: "cyberpunk neon", label: "Cyberpunk" },
  { value: "minimalist line art", label: "Minimalist" },
];

interface Img { id: string; prompt: string; style: string | null; image_url: string }

const Images = () => {
  const { user } = useAuth();
  const { spend, refund } = useCredits();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("default");
  const [loading, setLoading] = useState(false);
  const [gallery, setGallery] = useState<Img[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Transform photo state
  const [tfFile, setTfFile] = useState<File | null>(null);
  const [tfPreview, setTfPreview] = useState<string>("");
  const [tfPrompt, setTfPrompt] = useState("");
  const [tfStyle, setTfStyle] = useState("default");
  const [tfDragOver, setTfDragOver] = useState(false);
  const [tfLoading, setTfLoading] = useState(false);
  const [tfResult, setTfResult] = useState<string>("");

  useEffect(() => { load(); }, []);
  const load = async () => {
    const { data } = await supabase.from("generated_images").select("*").order("created_at", { ascending: false }).limit(40);
    setGallery(data ?? []);
  };

  const generate = async () => {
    const p = prompt.trim();
    if (!p || !user) return;
    if (p.length > 1000) { toast.error("Prompt too long"); return; }
    if (!(await spend())) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-image", { body: { prompt: p, style, adminKey: getAdminKey() } });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const url = (data as any).image_url as string;
      await supabase.from("generated_images").insert({ user_id: user.id, prompt: p, style, image_url: url });
      toast.success("Image generated!");
      setPrompt("");
      load();
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const importFiles = async (files: FileList | File[]) => {
    if (!user) { toast.error("Sign in to import"); return; }
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (list.length === 0) { toast.error("Drop image files only"); return; }
    setUploading(true);
    try {
      for (const file of list) {
        if (file.size > 50 * 1024 * 1024) { toast.error(`${file.name} > 50MB`); continue; }
        const ext = file.name.split(".").pop() || "png";
        const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("user-images").upload(path, file, { contentType: file.type });
        if (upErr) throw upErr;
        const { data: pub } = await supabase.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24 * 365);
        await supabase.from("generated_images").insert({
          user_id: user.id, prompt: `Imported: ${file.name}`, style: "imported", image_url: pub.signedUrl,
        });
      }
      toast.success(`Imported ${list.length} image${list.length > 1 ? "s" : ""}`);
      load();
    } catch (e: any) {
      toast.error(e.message || "Import failed");
    } finally {
      setUploading(false);
    }
  };

  const pickTfFile = (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Image files only"); return; }
    if (file.size > 50 * 1024 * 1024) { toast.error("File > 50MB"); return; }
    setTfFile(file);
    setTfResult("");
    const reader = new FileReader();
    reader.onload = () => setTfPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const transform = async () => {
    if (!user) { toast.error("Sign in to transform"); return; }
    if (!tfFile) { toast.error("Drop a photo first"); return; }
    const p = tfPrompt.trim();
    if (!p) { toast.error("Describe the transformation"); return; }
    if (p.length > 1000) { toast.error("Prompt too long"); return; }
    if (!(await spend())) return;
    let charged = true;
    setTfLoading(true);
    try {
      const ext = tfFile.name.split(".").pop() || "png";
      const path = `${user.id}/source/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("user-images").upload(path, tfFile, { contentType: tfFile.type });
      if (upErr) throw upErr;
      const { data: pub } = await supabase.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24 * 365);
      const { data, error } = await supabase.functions.invoke("edit-image", {
        body: { sourceUrl: pub.signedUrl, prompt: p, style: tfStyle },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      const url = (data as any).image_url as string;
      await supabase.from("generated_images").insert({
        user_id: user.id, prompt: `Transform: ${p}`, style: tfStyle, image_url: url,
      });
      setTfResult(url);
      toast.success("Photo transformed!");
      load();
    } catch (e: any) {
      if (charged) {
        await refund();
        charged = false;
      }
      toast.error(e.message || "Transform failed");
    } finally {
      setTfLoading(false);
    }
  };

  const download = (img: Img) => {
    const a = document.createElement("a");
    a.href = img.image_url;
    a.download = `nexses-${img.id}.png`;
    a.click();
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-8 space-y-8">
          <div className="space-y-2">
            <h1 className="font-display text-3xl md:text-4xl font-bold">AI Image Studio</h1>
            <p className="text-muted-foreground">Describe anything. Watch it materialize.</p>
          </div>

          <div className="glass-strong rounded-2xl p-5 space-y-4">
            <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)}
              placeholder="A neon koi swimming through a digital ocean of stars…"
              rows={3} className="bg-secondary/50 resize-none" />
            <div className="flex flex-col sm:flex-row gap-3">
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger className="bg-secondary/50 sm:w-56"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {styles.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button onClick={generate} disabled={loading || !prompt.trim()}
                className="bg-gradient-primary text-primary-foreground border-0 glow flex-1 sm:flex-none">
                {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating…</> :
                          <><Sparkles className="w-4 h-4 mr-2" />Generate</>}
              </Button>
            </div>
          </div>

          <label
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault(); setDragOver(false);
              if (e.dataTransfer.files?.length) importFiles(e.dataTransfer.files);
            }}
            className={`block cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
              dragOver ? "border-primary bg-primary/10 scale-[1.01]" : "border-border glass hover:border-primary/50"
            }`}
          >
            <input type="file" accept="image/*" multiple className="hidden"
              onChange={(e) => e.target.files && importFiles(e.target.files)} />
            <div className="flex flex-col items-center gap-2">
              {uploading ? (
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              ) : (
                <Upload className="w-8 h-8 text-primary" />
              )}
              <p className="font-medium">{uploading ? "Importing…" : "Drag & drop images here"}</p>
              <p className="text-sm text-muted-foreground">or click to browse · PNG, JPG, WEBP up to 50MB</p>
            </div>
          </label>

          {/* Transform photo → AI */}
          <div className="glass-strong rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-primary" />
              <h2 className="font-display text-xl font-semibold">Transform photo to AI art</h2>
            </div>
            <p className="text-sm text-muted-foreground">Drag a normal photo, describe how you want it transformed, and let AI repaint it.</p>

            <div className="grid md:grid-cols-2 gap-4">
              <label
                onDragOver={(e) => { e.preventDefault(); setTfDragOver(true); }}
                onDragLeave={() => setTfDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault(); setTfDragOver(false);
                  const f = e.dataTransfer.files?.[0]; if (f) pickTfFile(f);
                }}
                className={`relative block cursor-pointer rounded-xl border-2 border-dashed p-4 text-center transition-all min-h-[200px] flex items-center justify-center ${
                  tfDragOver ? "border-primary bg-primary/10" : "border-border bg-secondary/30 hover:border-primary/50"
                }`}
              >
                <input type="file" accept="image/*" className="hidden"
                  onChange={(e) => e.target.files?.[0] && pickTfFile(e.target.files[0])} />
                {tfPreview ? (
                  <>
                    <img src={tfPreview} alt="Source" className="max-h-48 rounded-lg object-contain" />
                    <button
                      type="button"
                      onClick={(e) => { e.preventDefault(); setTfFile(null); setTfPreview(""); setTfResult(""); }}
                      className="absolute top-2 right-2 bg-background/80 rounded-full p-1 hover:bg-background"
                      aria-label="Remove"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-7 h-7 text-primary" />
                    <p className="text-sm font-medium">Drop your photo here</p>
                    <p className="text-xs text-muted-foreground">or click · max 50MB</p>
                  </div>
                )}
              </label>

              <div className="rounded-xl bg-secondary/30 p-2 min-h-[200px] flex items-center justify-center">
                {tfLoading ? (
                  <div className="text-center space-y-2">
                    <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" />
                    <p className="text-xs text-muted-foreground">Reimagining…</p>
                  </div>
                ) : tfResult ? (
                  <img src={tfResult} alt="AI result" className="max-h-48 rounded-lg object-contain" />
                ) : (
                  <div className="text-center text-muted-foreground text-sm">
                    <Sparkles className="w-7 h-7 mx-auto mb-2 opacity-50" />
                    AI result will appear here
                  </div>
                )}
              </div>
            </div>

            <Textarea value={tfPrompt} onChange={(e) => setTfPrompt(e.target.value)}
              placeholder="Make it a cyberpunk anime portrait with neon lights…"
              rows={2} className="bg-secondary/50 resize-none" />
            <div className="flex flex-col sm:flex-row gap-3">
              <Select value={tfStyle} onValueChange={setTfStyle}>
                <SelectTrigger className="bg-secondary/50 sm:w-56"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {styles.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button onClick={transform} disabled={tfLoading || !tfFile || !tfPrompt.trim()}
                className="bg-gradient-primary text-primary-foreground border-0 glow flex-1 sm:flex-none">
                {tfLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Transforming…</> :
                            <><Wand2 className="w-4 h-4 mr-2" />Transform</>}
              </Button>
            </div>
          </div>

          {loading && (
            <div className="aspect-square max-w-md mx-auto rounded-2xl glass animate-shimmer flex items-center justify-center">
              <div className="text-center space-y-2">
                <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
                <p className="text-sm text-muted-foreground">Painting your vision…</p>
              </div>
            </div>
          )}

          <div>
            <h2 className="font-display text-xl font-semibold mb-4">Gallery</h2>
            {gallery.length === 0 ? (
              <div className="glass rounded-2xl p-12 text-center">
                <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">Your creations will appear here</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {gallery.map((img) => (
                  <div key={img.id} className="group relative rounded-2xl overflow-hidden glass animate-fade-in-up">
                    <img src={img.image_url} alt={img.prompt} className="w-full aspect-square object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                      <p className="text-xs line-clamp-2 mb-2">{img.prompt}</p>
                      <Button size="sm" variant="outline" onClick={() => download(img)} className="glass">
                        <Download className="w-3 h-3 mr-1" />Download
                      </Button>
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

export default Images;
