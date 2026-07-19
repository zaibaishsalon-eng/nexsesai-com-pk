import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface CreditsCtx {
  credits: number | null;
  resetAt: string | null;
  refresh: () => Promise<void>;
  /** Attempts to spend 1 credit. Returns true if action may proceed. Shows out-of-credits dialog otherwise. */
  spend: () => Promise<boolean>;
}

const Ctx = createContext<CreditsCtx | null>(null);

export const CreditsProvider = ({ children }: { children: ReactNode }) => {
  const [credits, setCredits] = useState<number | null>(null);
  const [resetAt, setResetAt] = useState<string | null>(null);
  const [outOpen, setOutOpen] = useState(false);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setCredits(null); return; }
    // Check for new-day reset via server, then read fresh values.
    const { data: checked } = await (supabase as any).functions.invoke("check-credits");
    if (checked && typeof checked.credits === "number") {
      setCredits(checked.credits);
      setResetAt(checked.resetAt ?? null);
      return;
    }
    const { data } = await (supabase as any)
      .from("profiles")
      .select("credits, credits_reset_at")
      .eq("id", user.id)
      .maybeSingle();
    if (data) {
      setCredits((data as any).credits ?? 0);
      setResetAt((data as any).credits_reset_at ?? null);
    }
  }, []);

  useEffect(() => {
    refresh();
    const { data: sub } = supabase.auth.onAuthStateChange(() => refresh());
    return () => sub.subscription.unsubscribe();
  }, [refresh]);

  const spend = useCallback(async () => {
    const { data, error } = await (supabase as any).functions.invoke("consume-credit");
    if (error) { setOutOpen(true); return false; }
    const remaining = (data?.remaining as number | undefined) ?? -1;
    if (remaining < 0) {
      setCredits(0);
      setOutOpen(true);
      return false;
    }
    setCredits(remaining);
    return true;
  }, []);

  return (
    <Ctx.Provider value={{ credits, resetAt, refresh, spend }}>
      {children}
      <Dialog open={outOpen} onOpenChange={setOutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Out of credits!</DialogTitle>
            <DialogDescription>
              Your balance will refresh tomorrow at 00:00 UTC, or upgrade to Pro or Studio for more.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOutOpen(false)}>Wait for reset</Button>
            <Button onClick={() => { setOutOpen(false); navigate("/pricing"); }}
              className="bg-gradient-primary text-primary-foreground">
              Upgrade
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  );
};

export const useCredits = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCredits must be used within CreditsProvider");
  return ctx;
};
