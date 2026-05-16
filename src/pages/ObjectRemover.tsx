import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Upload, Eraser, X, Download, Loader2 } from "lucide-react";

const MIN_BYTES = 1 * 1024 * 1024;
const MAX_BYTES = 50 * 1024 * 1024;

const ObjectRemover = () => {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const pickFile = async (f: File) => {
    if (!user) return;
    if (!f.type.startsWith("image/")) { toast.error("Please choose an image"); return; }
    if (f.size < MIN_BYTES) { toast.error("Image must be at least 1 MB"); return; }
    if (f.size > MAX_BYTES) { toast.error("Image must be 50 MB or smaller"); return; }

    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);

    const ext = f.name.split(".").pop() || "jpg";
    const path = `${user.id}/object-remover/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("user-images").upload(path, f, { contentType: f.type });
    if (error) { toast.error("Upload failed"); return; }
    const { data } = supabase.storage.from("user-images").getPublicUrl(path);
    setSourceUrl(data.publicUrl);
  };

  const remove = async () => {
    if (!sourceUrl || !prompt.trim() || !user) return;
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/edit-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          sourceUrl,
          prompt: `Remove the following object(s) from the image completely: ${prompt.trim()}. Seamlessly inpaint the area where the object was, perfectly matching the surrounding background, lighting, shadows, and texture. Keep the rest of the image untouched. Photorealistic, no artifacts, no traces of the removed object.`,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) { toast.error(data.error || "Failed"); return; }
      setResult(data.image_url);
      await supabase.from("generated_images").insert({
        user_id: user.id,
        image_url: data.image_url,
        prompt: `Remove: ${prompt.trim()}`,
        style: "object-remover",
      });
      toast.success("Object removed");
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  const clear = () => { setFile(null); setPreview(null); setSourceUrl(null); setResult(null); };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">AI Image Object Remover</h1>
            <p className="text-muted-foreground">Upload a photo (1 MB – 50 MB) and describe what to remove.</p>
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
                <p className="text-xs text-muted-foreground mt-1">JPG / PNG / WEBP — between 1 MB and 50 MB</p>
              </label>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                <div className="relative">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Original</p>
                  <img src={preview} alt="source" className="w-full rounded-xl border border-border" />
                  <Button onClick={clear} size="icon" variant="secondary" className="absolute top-8 right-2">
                    <X className="w-4 h-4" />
                  </Button>
                  {file && <p className="text-xs text-muted-foreground mt-2">{(file.size / 1024 / 1024).toFixed(1)} MB</p>}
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
              placeholder="What should we remove? e.g. 'the person in the red jacket', 'the trash can on the left', 'power lines in the sky'"
              rows={3}
              maxLength={1000}
            />

            <Button
              onClick={remove}
              disabled={!sourceUrl || !prompt.trim() || loading}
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
