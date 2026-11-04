import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, Eye, EyeOff, CheckCircle2, XCircle, Plug, Camera, KeyRound, Save, User as UserIcon } from "lucide-react";
import { hasBypass, setBypass, setByok } from "@/lib/modelUsage";
import { ShieldCheck } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useTheme } from "@/components/ThemeProvider";
import { THEMES, THEME_STORAGE_KEY } from "@/lib/themes";

const SaveBar = ({ onClick, loading, disabled }: { onClick: () => void; loading: boolean; disabled?: boolean }) => (
  <div className="flex justify-end pt-4 border-t border-border/60">
    <Button onClick={onClick} disabled={loading || disabled}
      className="bg-gradient-primary text-primary-foreground border-0 min-w-36 transition-all duration-300 btn-glow-hover">
      {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
      {loading ? "Saving…" : "Save Changes"}
    </Button>
  </div>
);

const Settings = () => {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const { theme, setTheme } = useTheme();
  const [language, setLanguage] = useState("en");
  const [saving, setSaving] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const [bypass, setBypassState] = useState(() => hasBypass());
  const [aiModel, setAiModel] = useState(() => localStorage.getItem("nexses-default-model") ?? "nexses-fast");
  const [maxTokens, setMaxTokens] = useState(() => Number(localStorage.getItem("nexses-max-tokens") ?? 2048));
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [replicateToken, setReplicateToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [savedTokenMask, setSavedTokenMask] = useState<string | null>(null);
  const [savingToken, setSavingToken] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [byokOpen, setByokOpen] = useState(false);
  const [byokKey, setByokKey] = useState("");
  const [byokMask, setByokMask] = useState<string | null>(null);
  const [savingByok, setSavingByok] = useState(false);

  const maskToken = (t: string) => (t.length <= 8 ? "••••" : `${t.slice(0, 4)}••••${t.slice(-4)}`);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) {
        setDisplayName(data.display_name ?? "");
        if (!localStorage.getItem(THEME_STORAGE_KEY)) setTheme(data.theme);
        setLanguage(data.language);
        if (data.avatar_url) {
          supabase.storage.from("user-images").createSignedUrl(data.avatar_url, 3600)
            .then(({ data: u }) => u && setAvatarUrl(u.signedUrl));
        }
      }
    });
    supabase.functions.invoke("get-replicate-token-status").then(({ data }) => {
      if (data?.hasToken && data.mask) setSavedTokenMask(data.mask);
    });
    supabase.functions.invoke("byok-token", { body: { action: "status" } }).then(({ data }) => {
      if (data?.hasKey) { setByokMask(data.mask); setByok(true); }
    });
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    const name = displayName.trim();
    if (name.length > 100) { toast.error("Name must be under 100 characters"); return; }
    setSaving(true);
    if (adminKey.trim()) {
      const { data } = await supabase.functions.invoke("verify-admin-key", { body: { key: adminKey.slice(0, 100) } });
      if (data?.ok) { setBypass(true, adminKey.trim()); setBypassState(true); setAdminKey(""); toast.success("Admin bypass activated — unlimited Pro & Vision"); }
      else toast.error("Invalid admin access key");
    }
    const { error } = await supabase.from("profiles").update({ display_name: name }).eq("id", user.id);
    setSaving(false);
    if (error) { toast.error("Could not save"); return; }
    toast.success("Account saved");
  };

  const savePrefs = async () => {
    if (!user) return;
    setSavingPrefs(true);
    const { error } = await supabase.from("profiles").update({ theme, language }).eq("id", user.id);
    localStorage.setItem("nexses-default-model", aiModel);
    localStorage.setItem("nexses-max-tokens", String(maxTokens));
    setSavingPrefs(false);
    if (error) { toast.error("Could not save"); return; }
    toast.success("Preferences saved");
  };

  const uploadAvatar = async (file: File) => {
    if (!user) return;
    if (!file.type.startsWith("image/")) { toast.error("Please choose an image"); return; }
    if (file.size < 1024 || file.size > 50 * 1024 * 1024) { toast.error("Image must be 1 KB – 50 MB"); return; }
    setUploadingAvatar(true);
    const path = `${user.id}/avatar-${Date.now()}.${file.name.split(".").pop() || "png"}`;
    const { error } = await supabase.storage.from("user-images").upload(path, file, { upsert: true });
    if (!error) await supabase.from("profiles").update({ avatar_url: path }).eq("id", user.id);
    setUploadingAvatar(false);
    if (error) { toast.error("Upload failed"); return; }
    setAvatarUrl(URL.createObjectURL(file));
    toast.success("Avatar updated");
  };

  const changePassword = async () => {
    if (newPw.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    if (newPw !== confirmPw) { toast.error("Passwords don't match"); return; }
    setSavingPw(true);
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setSavingPw(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password changed");
    setPwOpen(false); setNewPw(""); setConfirmPw("");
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
    const { data, error } = await supabase.functions.invoke("save-replicate-token", { body: { token } });
    setSavingToken(false);
    if (error || !data?.ok) { toast.error(data?.error || "Could not save token"); return; }
    setSavedTokenMask(data.mask ?? maskToken(token));
    setReplicateToken("");
    toast.success("Replicate token saved");
  };

  const removeToken = async () => {
    if (!user) return;
    const { data, error } = await supabase.functions.invoke("delete-replicate-token");
    if (error || !data?.ok) { toast.error("Could not remove"); return; }
    setSavedTokenMask(null);
    setTestResult(null);
    toast.success("Token removed");
  };

  const saveByok = async () => {
    const key = byokKey.trim();
    if (!key) { toast.error("Paste your API key first"); return; }
    setSavingByok(true);
    const { data, error } = await supabase.functions.invoke("byok-token", { body: { action: "save", apiKey: key } });
    setSavingByok(false);
    if (error || !data?.ok) { toast.error(data?.error || "Could not save the key"); return; }
    setByokMask(data.mask);
    setByok(true);
    setByokKey("");
    setByokOpen(false);
    toast.success("Personal key connected — limits removed");
  };

  const removeByok = async () => {
    const { data, error } = await supabase.functions.invoke("byok-token", { body: { action: "remove" } });
    if (error || !data?.ok) { toast.error("Could not remove the key"); return; }
    setByokMask(null);
    setByok(false);
    toast.success("Personal key removed");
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
            <h2 className="font-display text-lg font-semibold">Account</h2>
            <div className="flex flex-col sm:flex-row gap-5 sm:items-end">
              <label className="group relative w-24 h-24 shrink-0 rounded-2xl border-2 border-dashed border-border hover:border-accent cursor-pointer overflow-hidden bg-secondary/40 flex items-center justify-center transition-all duration-300"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) uploadAvatar(f); }}>
                {avatarUrl ? <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" /> : <UserIcon className="w-8 h-8 text-muted-foreground" />}
                <span className="absolute inset-0 bg-background/70 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  {uploadingAvatar ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
                </span>
                <input type="file" accept="image/*" className="hidden" disabled={uploadingAvatar}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadAvatar(f); e.target.value = ""; }} />
              </label>
              <div className="flex-1 space-y-2">
                <Label>Email</Label>
                <Input value={user?.email ?? ""} disabled className="bg-secondary/50" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Display name</Label>
              <Input value={displayName} maxLength={100} onChange={(e) => setDisplayName(e.target.value)} className="bg-secondary/50" placeholder="Your name" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Admin Access Key</Label>
                {bypass && <span className="flex items-center gap-1 text-xs text-accent"><ShieldCheck className="w-3.5 h-3.5" /> Bypass active</span>}
              </div>
              <Input type="password" value={adminKey} maxLength={100} onChange={(e) => setAdminKey(e.target.value)}
                className="bg-secondary/50" placeholder={bypass ? "Unlimited access enabled" : "Enter key"} autoComplete="off" />
            </div>
            <Button variant="outline" onClick={() => setPwOpen(true)} className="gap-2">
              <KeyRound className="w-4 h-4" /> Change Password
            </Button>
            <SaveBar onClick={saveProfile} loading={saving} />
          </div>

          <Dialog open={pwOpen} onOpenChange={setPwOpen}>
            <DialogContent>
              <DialogHeader><DialogTitle>Change password</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="space-y-2"><Label>New password</Label>
                  <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" /></div>
                <div className="space-y-2"><Label>Confirm password</Label>
                  <Input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} autoComplete="new-password" /></div>
              </div>
              <DialogFooter>
                <Button onClick={changePassword} disabled={savingPw} className="bg-gradient-primary text-primary-foreground border-0">
                  {savingPw && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Update password
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={byokOpen} onOpenChange={setByokOpen}>
            <DialogContent className="glass">
              <DialogHeader>
                <DialogTitle>Bring Your Own Key</DialogTitle>
                <DialogDescription>
                  Paste an OpenAI-compatible API key. It is verified with the provider before saving; once connected, all daily and monthly limits are removed and Pro models unlock.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label>Personal API key</Label>
                <Input type="password" value={byokKey} onChange={(e) => setByokKey(e.target.value)}
                  placeholder="sk-…" autoComplete="off" spellCheck={false} className="bg-secondary/50 font-mono" />
              </div>
              <DialogFooter className="gap-2">
                <Button variant="ghost" onClick={() => setByokOpen(false)}>Cancel</Button>
                <Button onClick={saveByok} disabled={savingByok || !byokKey.trim()}
                  className="bg-gradient-primary text-primary-foreground border-0">
                  {savingByok && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Connect key
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <div className="glass-strong rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-semibold">Preferences</h2>
            <div className="space-y-2">
              <Label htmlFor="theme-selector">Theme</Label>
              <Select value={theme} onValueChange={setTheme}>
                <SelectTrigger id="theme-selector" className="bg-secondary/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {THEMES.map((option) => <SelectItem key={option.id} value={option.id}>{option.label}</SelectItem>)}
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
            <div className="space-y-2">
              <Label>Default AI Model</Label>
              <Select value={aiModel} onValueChange={setAiModel}>
                <SelectTrigger className="bg-secondary/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="nexses-fast">Nexses-Fast</SelectItem>
                  <SelectItem value="nexses-pro">Nexses-Pro</SelectItem>
                  <SelectItem value="nexses-vision">Nexses-Vision</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between"><Label>Max Response Tokens</Label>
                <span className="text-sm font-mono text-accent">{maxTokens.toLocaleString()}</span></div>
              <Slider min={256} max={8192} step={256} value={[maxTokens]} onValueChange={(v) => setMaxTokens(v[0])} />
              <div className="flex justify-between text-xs text-muted-foreground"><span>256</span><span>8,192</span></div>
            </div>
            <SaveBar onClick={savePrefs} loading={savingPrefs} />
          </div>

          <div className="glass-strong rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold">Bring Your Own Key</h2>
                <p className="text-sm text-muted-foreground">Connect your personal API key to remove all usage limits and unlock Pro models</p>
              </div>
              {byokMask && (
                <span className="text-xs px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                  Connected
                </span>
              )}
            </div>

            {byokMask ? (
              <div className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2 text-sm">
                <span className="font-mono">{byokMask}</span>
                <Button variant="ghost" size="sm" onClick={removeByok}>Remove</Button>
              </div>
            ) : (
              <Button variant="outline" onClick={() => setByokOpen(true)} className="gap-2">
                <KeyRound className="w-4 h-4" /> Add personal API key
              </Button>
            )}
            <p className="text-xs text-muted-foreground">
              Your key is validated with the provider and stored securely on your account — it never appears in your browser or in chats.
            </p>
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
            </div>
            <SaveBar onClick={saveToken} loading={savingToken} disabled={!replicateToken.trim()} />
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default Settings;
