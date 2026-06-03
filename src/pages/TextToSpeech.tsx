import { useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mic, Play, Pause, Download, Loader2 } from "lucide-react";

interface Voice {
  id: string;
  name: string;
  gender: "Male" | "Female" | "Neutral";
  accent: string;
  style: string;
}

const VOICES: Voice[] = [
  { id: "9BWtsMINqrJLrRacOk9x", name: "Aria", gender: "Female", accent: "American", style: "Expressive" },
  { id: "CwhRBWXzGAHq8TQ4Fs17", name: "Roger", gender: "Male", accent: "American", style: "Confident" },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", gender: "Female", accent: "American", style: "Soft" },
  { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura", gender: "Female", accent: "American", style: "Upbeat" },
  { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", gender: "Male", accent: "Australian", style: "Natural" },
  { id: "JBFqnCBsd6RMkjVDRZzb", name: "George", gender: "Male", accent: "British", style: "Warm" },
  { id: "N2lVS1w4EtoT3dr4eOWO", name: "Callum", gender: "Male", accent: "Transatlantic", style: "Intense" },
  { id: "SAz9YHcvj6GT2YYXdXww", name: "River", gender: "Neutral", accent: "American", style: "Confident" },
  { id: "TX3LPaxmHKxFdv7VOQHJ", name: "Liam", gender: "Male", accent: "American", style: "Articulate" },
  { id: "XB0fDUnXU5powFXDhCwa", name: "Charlotte", gender: "Female", accent: "Swedish", style: "Seductive" },
  { id: "Xb7hH8MSUJpSbSDYk0k2", name: "Alice", gender: "Female", accent: "British", style: "Confident" },
  { id: "XrExE9yKIg1WjnnlVkGX", name: "Matilda", gender: "Female", accent: "American", style: "Friendly" },
  { id: "bIHbv24MWmeRgasZH58o", name: "Will", gender: "Male", accent: "American", style: "Friendly" },
  { id: "cgSgspJ2msm6clMCkdW9", name: "Jessica", gender: "Female", accent: "American", style: "Empathetic" },
  { id: "cjVigY5qzO86Huf0OWal", name: "Eric", gender: "Male", accent: "American", style: "Friendly" },
  { id: "iP95p4xoKVk53GoZ742B", name: "Chris", gender: "Male", accent: "American", style: "Casual" },
  { id: "nPczCjzI2devNBz1zQrb", name: "Brian", gender: "Male", accent: "American", style: "Deep" },
  { id: "onwK4e9ZLuTAKqWW03F9", name: "Daniel", gender: "British", accent: "British", style: "Authoritative" } as Voice,
  { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily", gender: "Female", accent: "British", style: "Warm" },
  { id: "pqHfZKP75CvOlQylNhV4", name: "Bill", gender: "Male", accent: "American", style: "Trustworthy" },
];

const TextToSpeech = () => {
  const [text, setText] = useState("");
  const [voiceId, setVoiceId] = useState(VOICES[0].id);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const filtered = useMemo(() => {
    const q = filter.toLowerCase();
    if (!q) return VOICES;
    return VOICES.filter(
      (v) => v.name.toLowerCase().includes(q) || v.accent.toLowerCase().includes(q) || v.style.toLowerCase().includes(q) || v.gender.toLowerCase().includes(q)
    );
  }, [filter]);

  const generate = async () => {
    const trimmed = text.trim();
    if (!trimmed) { toast.error("Enter some text"); return; }
    if (trimmed.length > 5000) { toast.error("Max 5000 characters"); return; }
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ text: trimmed, voiceId }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Failed" }));
        toast.error(err.error || "Failed to generate audio");
        return;
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      setAudioUrl(url);
      setTimeout(() => audioRef.current?.play(), 100);
    } catch {
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) audioRef.current.pause(); else audioRef.current.play();
  };

  const selectedVoice = VOICES.find((v) => v.id === voiceId);

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 md:p-8">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-primary glow flex items-center justify-center">
                <Mic className="w-5 h-5 text-primary-foreground" />
              </div>
              <h1 className="font-display text-3xl font-bold text-gradient">Text to Speech</h1>
            </div>
            <p className="text-muted-foreground">Generate studio-quality voiceover with {VOICES.length}+ AI voices.</p>
          </div>

          <div className="glass rounded-2xl p-5 space-y-4">
            <div className="grid md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-wider text-muted-foreground">Voice</label>
                <Select value={voiceId} onValueChange={setVoiceId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-80">
                    <div className="p-2 sticky top-0 bg-popover">
                      <Input placeholder="Search voices…" value={filter} onChange={(e) => setFilter(e.target.value)} className="h-8" />
                    </div>
                    {filtered.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name} · {v.gender} · {v.accent} · {v.style}
                      </SelectItem>
                    ))}
                    {filtered.length === 0 && <div className="px-2 py-3 text-xs text-muted-foreground">No matches</div>}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs uppercase tracking-wider text-muted-foreground">Selected</label>
                <div className="glass rounded-md px-3 py-2 text-sm">
                  {selectedVoice ? `${selectedVoice.name} — ${selectedVoice.accent}, ${selectedVoice.style}` : "—"}
                </div>
              </div>
            </div>

            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type or paste the text you want to convert to speech…"
              rows={8}
              maxLength={5000}
              className="resize-none"
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{text.length} / 5000</span>
              <span>MP3 · 44.1kHz · 128kbps</span>
            </div>

            <Button
              onClick={generate}
              disabled={loading || !text.trim()}
              className="w-full bg-gradient-primary text-primary-foreground border-0 hover:opacity-90"
            >
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating…</> : <><Mic className="w-4 h-4 mr-2" /> Generate Voice</>}
            </Button>
          </div>

          {audioUrl && (
            <div className="glass rounded-2xl p-5 space-y-3 animate-fade-in-up">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Your audio</h3>
                <a href={audioUrl} download={`tts-${Date.now()}.mp3`}>
                  <Button size="sm" variant="outline" className="gap-1.5"><Download className="w-4 h-4" /> Download</Button>
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Button onClick={togglePlay} size="icon" className="bg-gradient-primary text-primary-foreground border-0 shrink-0">
                  {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                <audio
                  ref={audioRef}
                  src={audioUrl}
                  controls
                  className="flex-1"
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
};

export default TextToSpeech;
