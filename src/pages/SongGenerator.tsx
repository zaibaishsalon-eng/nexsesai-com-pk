import { useState, useRef } from "react";
import { AppShell } from "@/components/AppShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Music, Play, Pause, Download, TriangleAlert } from "lucide-react";

const GENRES = [
  { id: "rap", label: "Rap", emoji: "🎤" },
  { id: "cinematic", label: "Cinematic", emoji: "🎬" },
  { id: "emotional", label: "Emotional", emoji: "💔" },
  { id: "pop", label: "Pop", emoji: "🎵" },
  { id: "rock", label: "Rock", emoji: "🎸" },
  { id: "lofi", label: "Lo-Fi", emoji: "🌙" },
  { id: "electronic", label: "Electronic", emoji: "🎹" },
  { id: "jazz", label: "Jazz", emoji: "🎷" },
  { id: "classical", label: "Classical", emoji: "🎻" },
];

export default function SongGenerator() {
  const [prompt, setPrompt] = useState("");
  const [genre, setGenre] = useState("cinematic");
  const [duration, setDuration] = useState(30);
  const [loading, setLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [upgradeMessage, setUpgradeMessage] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const generate = async () => {
    if (!prompt.trim()) {
      toast.error("Describe your song first");
      return;
    }
    setLoading(true);
    setAudioUrl(null);
    setUpgradeMessage(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/song`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ prompt, genre: GENRES.find(g => g.id === genre)?.label, duration }),
      });
      const data = await res.json();
      if (data?.upgradeRequired) {
        setUpgradeMessage(data.error || "Music generation requires a paid ElevenLabs plan.");
        toast.error(data.error || "Music generation requires a paid ElevenLabs plan.");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Failed");
      setAudioUrl(`data:${data.mime};base64,${data.audio}`);
      toast.success("Song ready!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play();
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-3xl mx-auto p-6 md:p-10 space-y-8">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-primary glow flex items-center justify-center">
                <Music className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="font-display text-3xl font-bold text-gradient">AI Song Generator</h1>
                <p className="text-sm text-muted-foreground">Create original music with AI — pick a vibe and describe your track</p>
              </div>
            </div>
          </div>

          <div className="glass-strong rounded-2xl p-6 space-y-6">
            {upgradeMessage && (
              <Alert>
                <TriangleAlert className="h-4 w-4" />
                <AlertTitle>Upgrade required</AlertTitle>
                <AlertDescription>{upgradeMessage}</AlertDescription>
              </Alert>
            )}

            <div>
              <label className="text-sm font-medium mb-3 block">Choose a style</label>
              <div className="grid grid-cols-3 gap-2">
                {GENRES.map(g => (
                  <button
                    key={g.id}
                    onClick={() => setGenre(g.id)}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                      genre === g.id
                        ? "bg-primary/15 border-primary text-primary"
                        : "border-border bg-secondary/30 hover:bg-secondary/60 text-foreground"
                    }`}
                  >
                    <div className="text-2xl mb-1">{g.emoji}</div>
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Describe your song</label>
              <Textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="e.g. an upbeat track about chasing dreams at midnight, with soaring synths and a hopeful chorus"
                rows={4}
                maxLength={2000}
                className="resize-none"
              />
              <div className="text-xs text-muted-foreground text-right mt-1">{prompt.length}/2000</div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <label className="font-medium">Duration</label>
                <span className="text-muted-foreground">{duration}s</span>
              </div>
              <Slider value={[duration]} onValueChange={v => setDuration(v[0])} min={10} max={120} step={5} />
            </div>

            <TooltipProvider>
              <Tooltip open={upgradeMessage ? undefined : false}>
                <TooltipTrigger asChild>
                  <span className="block w-full">
                    <Button onClick={generate} disabled={loading || !!upgradeMessage} className="w-full bg-gradient-primary text-primary-foreground border-0 hover:opacity-90" size="lg">
                      {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Composing...</> : <><Music className="w-4 h-4 mr-2" /> Generate Song</>}
                    </Button>
                  </span>
                </TooltipTrigger>
                {upgradeMessage && (
                  <TooltipContent>
                    <p className="max-w-xs">{upgradeMessage}</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          </div>

          {audioUrl && (
            <div className="glass-strong rounded-2xl p-6 space-y-4 animate-scale-in">
              <div className="flex items-center gap-4">
                <Button onClick={togglePlay} size="icon" className="w-14 h-14 rounded-full bg-gradient-primary text-primary-foreground border-0 hover:opacity-90">
                  {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
                </Button>
                <div className="flex-1">
                  <div className="font-medium">Your AI Song</div>
                  <div className="text-xs text-muted-foreground">{GENRES.find(g => g.id === genre)?.label} • {duration}s</div>
                </div>
                <Button asChild variant="outline" size="icon">
                  <a href={audioUrl} download={`nexses-song-${Date.now()}.mp3`}>
                    <Download className="w-4 h-4" />
                  </a>
                </Button>
              </div>
              <audio
                ref={audioRef}
                src={audioUrl}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                controls
                className="w-full"
              />
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
