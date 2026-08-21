import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useCredits } from "@/hooks/useCredits";
import { Upload, IdCard, X, Download, Loader2 } from "lucide-react";

const MIN_BYTES = 1 * 1024;                  // 1 KB
const MAX_BYTES = 50 * 1024 * 1024;        // 50 MB

const BG_OPTIONS = [
  { label: "White", value: "pure white (#ffffff)" },
  { label: "Light Blue", value: "light sky blue (#a7c7e7)" },
  { label: "Royal Blue", value: "royal blue (#1e3a8a)" },
  { label: "Red", value: "solid red (#c0392b)" },
  { label: "Light Gray", value: "neutral light gray (#e5e7eb)" },
];

const SIZE_OPTIONS = [
  { label: "Passport (2x2 in)", value: "2x2 inch US passport size" },
  { label: "Visa (35x45 mm)", value: "35x45 mm visa photo" },
  { label: "ID Card (1x1 in)", value: "1x1 inch ID card photo" },
  { label: "LinkedIn / Profile", value: "square professional headshot" },
];

const IdPhotoMaker = () => {
  const { user } = useAuth();
  const { spend, refund } = useCredits();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [bg, setBg] = useState(BG_OPTIONS[0].value);
  const [size, setSize] = useState(SIZE_OPTIONS[0].value);
  const [attire, setAttire] = useState("formal business attire (dark suit/blazer)");

  const pickFile = async (f: File) => {
    if (!user) return;
    if (!f.type.startsWith("image/")) { toast.error("Please choose an image"); return; }
    if (f.size < MIN_BYTES) { toast.error("Image must be at least 1 KB"); return; }
    if (f.size > MAX_BYTES) { toast.error("Image must be 50 MB or smaller"); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    const ext = f.name.split(".").pop() || "jpg";
    const path = `${user.id}/id-photo/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("user-images").upload(path, f, { contentType: f.type });
    if (error) { toast.error("Upload failed"); return; }
    const { data } = await supabase.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24 * 365);
    setSourceUrl(data.signedUrl);
  };

  const generate = async () => {
    if (!sourceUrl || !user) return;
    if (!(await spend())) return;
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const prompt = `Turn this photo into a professional ${size} ID/passport photo. Keep the person's face, identity, features, skin tone and hairstyle exactly the same — do not change their appearance. Replace the background with a clean, evenly lit ${bg} background, perfectly smooth with no shadows or gradients. Dress the person in clean ${attire}. Center the head and shoulders, look straight at the camera, neutral expression, eyes open, mouth closed. Sharp focus, even studio lighting, no harsh shadows on the face or background, high resolution, photorealistic, suitable for official documents.`;
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/edit-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ sourceUrl, prompt }),
      });
      const data = await resp.json();
      if (!resp.ok || data?.error) { await refund(); toast.error(data.error || "Failed"); return; }
      setResult(data.image_url);
      await supabase.from("generated_images").insert({
        user_id: user.id, image_url: data.image_url, prompt: "AI ID Photo", style: "id-photo",
      });
      toast.success("ID photo ready");
    } catch { toast.error("Network error"); } finally { setLoading(false); }
  };

  const clear = () => { setFile(null); setPreview(null); setSourceUrl(null); setResult(null); };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">AI ID Photo Maker</h1>
            <p className="text-muted-foreground">Create passport, visa and ID photos from a regular selfie (1 KB – 50 MB).</p>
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
                <p className="font-medium">Drop your selfie here or click to import</p>
                <p className="text-xs text-muted-foreground mt-1">Front-facing photo works best — 1 KB to 50 MB</p>
              </label>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                <div className="relative">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Original</p>
                  <img src={preview} alt="source" className="w-full rounded-xl border border-border" />
                  <Button onClick={clear} size="icon" variant="secondary" className="absolute top-8 right-2">
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">ID Photo</p>
                  {result ? (
                    <>
                      <img src={result} alt="result" className="w-full rounded-xl border border-border" />
                      <a href={result} download="id-photo.png">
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

            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Background</p>
                <div className="flex flex-wrap gap-2">
                  {BG_OPTIONS.map((o) => (
                    <Button key={o.label} size="sm" variant={bg === o.value ? "default" : "outline"}
                      onClick={() => setBg(o.value)}>{o.label}</Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Size</p>
                <div className="flex flex-wrap gap-2">
                  {SIZE_OPTIONS.map((o) => (
                    <Button key={o.label} size="sm" variant={size === o.value ? "default" : "outline"}
                      onClick={() => setSize(o.value)}>{o.label}</Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Attire</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { l: "Suit", v: "formal business attire (dark suit/blazer)" },
                    { l: "Shirt", v: "clean white collared shirt" },
                    { l: "Keep original", v: "the clothing they are already wearing" },
                  ].map((o) => (
                    <Button key={o.l} size="sm" variant={attire === o.v ? "default" : "outline"}
                      onClick={() => setAttire(o.v)}>{o.l}</Button>
                  ))}
                </div>
              </div>
            </div>

            <Button
              onClick={generate}
              disabled={!sourceUrl || loading}
              className="w-full bg-gradient-primary text-primary-foreground border-0 gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <IdCard className="w-4 h-4" />}
              {loading ? "Creating ID photo…" : "Create ID photo"}
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default IdPhotoMaker;
