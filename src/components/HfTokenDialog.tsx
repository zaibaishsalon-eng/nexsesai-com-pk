import { useCallback, useEffect, useState } from "react";
import { Settings2, Loader2, CheckCircle2, XCircle, Eye, EyeOff, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Status = { hasToken: boolean; mask: string | null };

export const useHfTokenStatus = () => {
  const [status, setStatus] = useState<Status>({ hasToken: false, mask: null });

  const reload = useCallback(async () => {
    const { data } = await supabase.functions.invoke("hf-token", { body: { action: "status" } });
    if (data) setStatus({ hasToken: !!data.hasToken, mask: data.mask ?? null });
  }, []);

  useEffect(() => { reload(); }, [reload]);

  return { status, reload };
};

interface Props {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSaved?: () => void;
  trigger?: "icon" | "button" | "none";
}

export const HfTokenDialog = ({ open, onOpenChange, onSaved, trigger = "icon" }: Props) => {
  const [token, setToken] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [mask, setMask] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    const { data } = await supabase.functions.invoke("hf-token", { body: { action: "status" } });
    setMask(data?.hasToken ? data.mask ?? "••••" : null);
  }, []);

  useEffect(() => { loadStatus(); }, [loadStatus]);

  const test = async () => {
    setTesting(true);
    setResult(null);
    const { data, error } = await supabase.functions.invoke("hf-token", {
      body: { action: "test", token: token.trim() },
    });
    setTesting(false);
    if (error || !data?.ok) {
      setResult({ ok: false, msg: data?.error || error?.message || "Check failed" });
      return;
    }
    setResult({ ok: true, msg: data.name ? `Token works — signed in as ${data.name}` : "Token works" });
  };

  const save = async () => {
    setSaving(true);
    const { data, error } = await supabase.functions.invoke("hf-token", {
      body: { action: "save", token: token.trim() },
    });
    setSaving(false);
    if (error || !data?.ok) {
      toast.error(data?.error || "Could not save the token");
      return;
    }
    setMask(data.mask ?? null);
    setToken("");
    setResult(null);
    toast.success("Your Hugging Face token is saved");
    onSaved?.();
    onOpenChange?.(false);
  };

  const remove = async () => {
    const { data } = await supabase.functions.invoke("hf-token", { body: { action: "delete" } });
    if (!data?.ok) { toast.error("Could not remove the token"); return; }
    setMask(null);
    toast.success("Token removed");
    onSaved?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger !== "none" && (
        <DialogTrigger asChild>
          {trigger === "icon" ? (
            <Button variant="ghost" size="icon" aria-label="Hugging Face token settings" className="shrink-0">
              <Settings2 className="w-5 h-5" />
            </Button>
          ) : (
            <Button variant="outline">
              <KeyRound className="w-4 h-4 mr-2" /> Hugging Face token
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="glass-strong sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Your Hugging Face token</DialogTitle>
          <DialogDescription>
            Generation runs on your own Hugging Face account. Create a free token at
            huggingface.co/settings/tokens with “Make calls to Inference Providers” enabled, then paste it here.
          </DialogDescription>
        </DialogHeader>

        {mask && (
          <div className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2 text-sm">
            <span className="font-mono">{mask}</span>
            <Button variant="ghost" size="sm" onClick={remove}>Remove</Button>
          </div>
        )}

        <div className="space-y-2">
          <Label>Access token</Label>
          <div className="relative">
            <Input
              type={show ? "text" : "password"}
              value={token}
              onChange={(e) => { setToken(e.target.value); setResult(null); }}
              placeholder="hf_..."
              autoComplete="off"
              spellCheck={false}
              className="bg-secondary/50 pr-10 font-mono"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Hide token" : "Show token"}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Stored privately for your account only and never shown to anyone else.
          </p>
        </div>

        {result && (
          <div className={`flex items-start gap-2 text-sm rounded-lg px-3 py-2 ${result.ok ? "bg-emerald-500/10 text-emerald-400" : "bg-destructive/10 text-destructive"}`}>
            {result.ok ? <CheckCircle2 className="w-4 h-4 mt-0.5" /> : <XCircle className="w-4 h-4 mt-0.5" />}
            <span className="break-all">{result.msg}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={test} disabled={testing || !token.trim()}>
            {testing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Test token
          </Button>
          <Button
            onClick={save}
            disabled={saving || !token.trim()}
            className="bg-gradient-primary text-primary-foreground border-0"
          >
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Save token
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
