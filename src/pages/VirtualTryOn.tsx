import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useCredits } from "@/hooks/useCredits";
import { Upload, Shirt, X, Download, Loader2 } from "lucide-react";

const MAX_BYTES = 50 * 1024 * 1024;        // 50 MB

type Slot = "person" | "clothing";

const VirtualTryOn = () => {
  const { user } = useAuth();
  const { spend, refund } = useCredits();

  const [personPreview, setPersonPreview] = useState<string | null>(null);
  const [personUrl, setPersonUrl] = useState<string | null>(null);
  const [clothingPreview, setClothingPreview] = useState<string | null>(null);
  const [clothingUrl, setClothingUrl] = useState<string | null>(null);

  const [notes, setNotes] = useState("");
  const [dragSlot, setDragSlot] = useState<Slot | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const pickFile = async (slot: Slot, f: File) => {
    if (!user) return;
    if (!f.type.startsWith("image/")) { toast.error("Please choose an image"); return; }
    if (f.size > MAX_BYTES) { toast.error("Image must be 50 MB or smaller"); return; }

    const preview = URL.createObjectURL(f);
    if (slot === "person") { setPersonPreview(preview); setPersonUrl(null); }
    else { setClothingPreview(preview); setClothingUrl(null); }
    setResult(null);

    const ext = f.name.split(".").pop() || "jpg";
    const path = `${user.id}/tryon-${slot}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("user-images").upload(path, f, { contentType: f.type });
    if (error) { toast.error("Upload failed"); return; }
    const { data } = await supabase.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24 * 365);
    if (slot === "person") setPersonUrl(data.signedUrl);
    else setClothingUrl(data.signedUrl);
  };

  const clearSlot = (slot: Slot) => {
    if (slot === "person") { setPersonPreview(null); setPersonUrl(null); }
    else { setClothingPreview(null); setClothingUrl(null); }
    setResult(null);
  };

  const tryOn = async () => {
    if (!personUrl || !clothingUrl || !user) return;
    if (!(await spend())) return;
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/virtual-tryon`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ personUrl, clothingUrl, notes: notes.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) { await refund(); toast.error(data.error || "Failed"); return; }
      setResult(data.image_url);
      await supabase.from("generated_images").insert({
        user_id: user.id,
        image_url: data.image_url,
        prompt: `Virtual try-on${notes.trim() ? `: ${notes.trim()}` : ""}`,
        style: "virtual-tryon",
      });
      toast.success("Try-on ready");
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  const DropZone = ({ slot, label, preview }: { slot: Slot; label: string; preview: string | null }) => (
    <div>
      <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{label}</p>
      {preview ? (
        <div className="relative">
          <img src={preview} alt={label} className="w-full aspect-square object-cover rounded-xl border border-border" />
          <Button onClick={() => clearSlot(slot)} size="icon" variant="secondary" className="absolute top-2 right-2">
            <X className="w-4 h-4" />
          </Button>
        </div>
      ) : (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragSlot(slot); }}
          onDragLeave={() => setDragSlot(null)}
          onDrop={(e) => { e.preventDefault(); setDragSlot(null); const f = e.dataTransfer.files?.[0]; if (f) pickFile(slot, f); }}
          className={`block aspect-square border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
            dragSlot === slot ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
          }`}
        >
          <input type="file" accept="image/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) pickFile(slot, f); }} />
          <Upload className="w-8 h-8 mb-2 text-muted-foreground" />
          <p className="text-sm font-medium">Drop or click to upload</p>
          <p className="text-xs text-muted-foreground mt-1">Up to 50 MB</p>
        </label>
      )}
    </div>
  );

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-3xl md:text-4xl font-bold text-gradient">Virtual Try-On Clothes</h1>
            <p className="text-muted-foreground">Upload your photo and a clothing photo — see yourself wearing it, powered by AI.</p>
          </div>

          <div className="glass rounded-2xl p-6 space-y-6">
            <div className="grid md:grid-cols-3 gap-4">
              <DropZone slot="person" label="Your photo" preview={personPreview} />
              <DropZone slot="clothing" label="Clothing item" preview={clothingPreview} />
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Result</p>
                {result ? (
                  <>
                    <img src={result} alt="try-on result" className="w-full aspect-square object-cover rounded-xl border border-border" />
                    <a href={result} download="virtual-tryon.png">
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

            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes — e.g. 'tuck the shirt in', 'wear it open', 'add matching black jeans'"
              rows={2}
              maxLength={500}
            />

            <Button
              onClick={tryOn}
              disabled={!personUrl || !clothingUrl || loading}
              className="w-full bg-gradient-primary text-primary-foreground border-0 gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shirt className="w-4 h-4" />}
              {loading ? "Dressing you up…" : "Try it on"}
            </Button>

            <p className="text-xs text-muted-foreground">
              Tip: use a clear, front-facing photo of yourself and a clean product shot of the clothing for the best result.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default VirtualTryOn;
