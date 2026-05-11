import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, Eye, EyeOff, CheckCircle2, XCircle, Plug } from "lucide-react";

const Settings = () => {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [theme, setTheme] = useState("dark");
  const [language, setLanguage] = useState("en");
  const [saving, setSaving] = useState(false);
  const [replicateToken, setReplicateToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [savedTokenMask, setSavedTokenMask] = useState<string | null>(null);
  const [savingToken, setSavingToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const maskToken = (t: string) => (t.length <= 8 ? "••••" : `${t.slice(0, 4)}••••${t.slice(-4)}`);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) {
        setDisplayName(data.display_name ?? "");
        setTheme(data.theme);
        setLanguage(data.language);
        document.documentElement.classList.toggle("dark", data.theme === "dark");
        document.documentElement.classList.toggle("light", data.theme === "light");
        if (data.replicate_api_token) setSavedTokenMask(maskToken(data.replicate_api_token));
      }
    });
  }, [user]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ display_name: displayName, theme, language }).eq("id", user.id);
    setSaving(false);
    if (error) { toast.error("Could not save"); return; }
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.classList.toggle("light", theme === "light");
    toast.success("Settings saved");
  };

  const testConnection = async () => {
    const token = replicateToken.trim();
    if (!token) { toast.error("Enter a token first"); return; }
    setTesting(true);
    setTestResult(null);
    const { data, error } = await supabase.functions.invoke("test-replicate-token", { body: { token } });
    setTesting(false);
    if (error || !data?.ok) {
      const msg = data?.error || error?.message || "Connection failed";
      setTestResult({ ok: false, msg });
      toast.error(msg);
      return;
    }
    setTestResult({ ok: true, msg: "Token is valid" });
    toast.success("Replicate connection successful");
  };

  const saveToken = async () => {
    if (!user) return;
    const token = replicateToken.trim();
    if (!token) { toast.error("Enter a token first"); return; }
    setSavingToken(true);
    const { error } = await supabase.from("profiles").update({ replicate_api_token: token }).eq("id", user.id);
    setSavingToken(false);
    if (error) { toast.error("Could not save token"); return; }
    setSavedTokenMask(maskToken(token));
    setReplicateToken("");
    toast.success("Replicate token saved");
  };

  const removeToken = async () => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update({ replicate_api_token: null }).eq("id", user.id);
    if (error) { toast.error("Could not remove"); return; }
    setSavedTokenMask(null);
    setTestResult(null);
    toast.success("Token removed");
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 md:px-8 py-8 space-y-8">
          <div>
            <h1 className="font-display text-3xl font-bold">Settings</h1>
            <p className="text-muted-foreground mt-1">Manage your profile and preferences</p>
          </div>

          <div className="glass-strong rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold">Profile</h2>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={user?.email ?? ""} disabled className="bg-secondary/50" />
            </div>
            <div className="space-y-2">
              <Label>Display name</Label>
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="bg-secondary/50" />
            </div>
          </div>

          <div className="glass-strong rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold">Preferences</h2>
            <div className="space-y-2">
              <Label>Theme</Label>
              <Select value={theme} onValueChange={setTheme}>
                <SelectTrigger className="bg-secondary/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Language</Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="bg-secondary/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="es">Español</SelectItem>
                  <SelectItem value="fr">Français</SelectItem>
                  <SelectItem value="de">Deutsch</SelectItem>
                  <SelectItem value="ja">日本語</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={save} disabled={saving} className="bg-gradient-primary text-primary-foreground border-0">
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Save changes
          </Button>
        </div>
      </div>
    </AppShell>
  );
};

export default Settings;
