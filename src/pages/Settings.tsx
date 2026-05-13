import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, Eye, EyeOff, CheckCircle2, XCircle, Plug, Check, Sparkles, Crown, Rocket } from "lucide-react";
import { Link } from "react-router-dom";

type PlanId = "free" | "pro" | "studio";
const PLANS: { id: PlanId; name: string; price: string; icon: any; tagline: string; features: string[] }[] = [
  { id: "free", name: "Free", price: "$0", icon: Sparkles, tagline: "For getting started", features: ["50 chat / day", "10 images / day", "Standard model"] },
  { id: "pro", name: "Pro", price: "$19/mo", icon: Rocket, tagline: "For daily creators", features: ["Unlimited chat", "500 images / mo", "Premium models", "Priority speed"] },
  { id: "studio", name: "Studio", price: "$49/mo", icon: Crown, tagline: "For teams at scale", features: ["Everything in Pro", "Unlimited images", "Team workspaces", "API access"] },
];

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
  const [plan, setPlan] = useState<PlanId>("free");
  const [planUpdatedAt, setPlanUpdatedAt] = useState<string | null>(null);
  const [switchingTo, setSwitchingTo] = useState<PlanId | null>(null);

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
        if ((data as any).plan) setPlan((data as any).plan as PlanId);
        if ((data as any).plan_updated_at) setPlanUpdatedAt((data as any).plan_updated_at);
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

  const switchPlan = async (next: PlanId) => {
    if (!user || next === plan) return;
    setSwitchingTo(next);
    const { error } = await supabase
      .from("profiles")
      .update({ plan: next, plan_updated_at: new Date().toISOString() } as any)
      .eq("id", user.id);
    setSwitchingTo(null);
    if (error) { toast.error("Could not update plan"); return; }
    setPlan(next);
    setPlanUpdatedAt(new Date().toISOString());
    const label = PLANS.find((p) => p.id === next)?.name ?? next;
    toast.success(next === "free" ? `Downgraded to ${label}` : `Upgraded to ${label} — entitlements applied`);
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
            </div>
          </div>

          <div className="glass-strong rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold">Plan & billing</h2>
                <p className="text-sm text-muted-foreground">
                  Current plan: <span className="text-foreground font-medium capitalize">{plan}</span>
                  {planUpdatedAt && <> · updated {new Date(planUpdatedAt).toLocaleDateString()}</>}
                </p>
              </div>
              <Link to="/pricing" className="text-xs text-primary hover:underline">Compare plans →</Link>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              {PLANS.map((p) => {
                const Icon = p.icon;
                const isCurrent = p.id === plan;
                const isLoading = switchingTo === p.id;
                return (
                  <div key={p.id} className={`rounded-xl p-4 border transition-all flex flex-col ${isCurrent ? "border-primary bg-primary/5 glow" : "border-border bg-secondary/30 hover:border-primary/40"}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-primary" />
                      <span className="font-display font-semibold">{p.name}</span>
                      {isCurrent && <span className="ml-auto text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/20 text-primary">Active</span>}
                    </div>
                    <div className="text-2xl font-display font-bold">{p.price}</div>
                    <p className="text-xs text-muted-foreground mb-3">{p.tagline}</p>
                    <ul className="space-y-1 mb-4 flex-1">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                          <Check className="w-3 h-3 text-primary mt-0.5 shrink-0" /> {f}
                        </li>
                      ))}
                    </ul>
                    <Button
                      size="sm"
                      disabled={isCurrent || isLoading || switchingTo !== null}
                      onClick={() => switchPlan(p.id)}
                      variant={isCurrent ? "outline" : "default"}
                      className={isCurrent ? "" : "bg-gradient-primary text-primary-foreground border-0"}
                    >
                      {isLoading && <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />}
                      {isCurrent ? "Current plan" : p.id === "free" ? "Downgrade" : `Switch to ${p.name}`}
                    </Button>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              Switching is instant — your entitlements update right away. This is a demo flow with no payment.
            </p>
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

          <div className="glass-strong rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold">Replicate API</h2>
                <p className="text-sm text-muted-foreground">Used to power video generation</p>
              </div>
              {savedTokenMask && (
                <span className="text-xs px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Connected
                </span>
              )}
            </div>

            {savedTokenMask && (
              <div className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2 text-sm">
                <span className="font-mono">{savedTokenMask}</span>
                <Button variant="ghost" size="sm" onClick={removeToken}>Remove</Button>
              </div>
            )}

            <div className="space-y-2">
              <Label>API token</Label>
              <div className="relative">
                <Input
                  type={showToken ? "text" : "password"}
                  value={replicateToken}
                  onChange={(e) => { setReplicateToken(e.target.value); setTestResult(null); }}
                  placeholder="r8_..."
                  autoComplete="off"
                  spellCheck={false}
                  className="bg-secondary/50 pr-10 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                  aria-label={showToken ? "Hide token" : "Show token"}
                >
                  {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Get a token at replicate.com/account/api-tokens. Stored securely on your profile.
              </p>
            </div>

            {testResult && (
              <div className={`flex items-start gap-2 text-sm rounded-lg px-3 py-2 ${testResult.ok ? "bg-emerald-500/10 text-emerald-400" : "bg-destructive/10 text-destructive"}`}>
                {testResult.ok ? <CheckCircle2 className="w-4 h-4 mt-0.5" /> : <XCircle className="w-4 h-4 mt-0.5" />}
                <span className="break-all">{testResult.msg}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={testConnection} disabled={testing || !replicateToken.trim()}>
                {testing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plug className="w-4 h-4 mr-2" />}
                Test connection
              </Button>
              <Button onClick={saveToken} disabled={savingToken || !replicateToken.trim()} className="bg-gradient-primary text-primary-foreground border-0">
                {savingToken && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Save token
              </Button>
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
