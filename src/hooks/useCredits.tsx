import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { getFreshSession } from "@/lib/authSession";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface CreditsCtx {
  credits: number | null;
  resetAt: string | null;
  refresh: () => Promise<void>;
  /** Attempts to spend `amount` credits (default 1). Returns true if action may proceed. Shows out-of-credits dialog otherwise. */
  spend: (amount?: number) => Promise<boolean>;
  /** Gives back `amount` credits when a paid action failed before delivering. */
  refund: (amount?: number) => Promise<void>;
}



const Ctx = createContext<CreditsCtx | null>(null);

export const CreditsProvider = ({ children }: { children: ReactNode }) => {
  const [credits, setCredits] = useState<number | null>(null);
  const [resetAt, setResetAt] = useState<string | null>(null);
  const [outOpen, setOutOpen] = useState(false);
  const [needed, setNeeded] = useState(1);

  const navigate = useNavigate();

  // Fast path: read the profile row directly (single cheap query) so the badge
  // paints immediately. The daily-reset check runs in the background and only
  // patches state if it actually changed something — it never blocks the UI.
  const refresh = useCallback(async () => {
    const session = await getFreshSession();
    const uid = session?.user?.id;

    if (!uid || !session?.access_token) {
      setCredits(null);
      setResetAt(null);
      return;
    }

    (supabase as any)
      .from("profiles")
      .select("credits, credits_reset_at")
      .eq("id", uid)
      .maybeSingle()
      .then(({ data, error }: any) => {
        if (!error && data) {
          setCredits(data.credits ?? 0);
          setResetAt(data.credits_reset_at ?? null);
        }
      })
      .catch(() => {});

    // Background reset reconciliation — deliberately not awaited.
    (supabase as any).functions.invoke("check-credits", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    }).then(({ data: checked, error }: any) => {
      if (error || checked?.authRequired) return;
      if (checked && typeof checked.credits === "number") {
        setCredits(checked.credits);
        if (checked.resetAt) setResetAt(checked.resetAt);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      // Session comes from the event — avoids an extra round-trip per auth change.
      if (session?.user) refresh();
      else { setCredits(null); setResetAt(null); }
    });
    refresh();
    return () => sub.subscription.unsubscribe();
  }, [refresh]);


  const spend = useCallback(async (amount = 1) => {
    setNeeded(amount);
    const session = await getFreshSession();
    if (!session?.access_token) {
      setCredits(null);
      setResetAt(null);
      return false;
    }

    const { data, error } = await (supabase as any).functions.invoke("consume-credit", {
      body: { amount },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (error) {
      const message = String(error.message ?? "");
      if (message.toLowerCase().includes("unauthorized")) {
        setCredits(null);
        setResetAt(null);
        return false;
      }

      setOutOpen(true);
      return false;
    }
    const remaining = (data?.remaining as number | undefined) ?? -1;
    if (remaining < 0) {
      if (typeof data?.balance === "number") setCredits(data.balance);
      setOutOpen(true);
      return false;
    }
    setCredits(remaining);
    return true;
  }, []);

  const refund = useCallback(async (amount = 1) => {
    const session = await getFreshSession();
    if (!session?.access_token) return;

    const { data } = await (supabase as any).functions.invoke("consume-credit", {
      body: { amount: -Math.abs(amount) },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (typeof data?.remaining === "number") setCredits(data.remaining);
  }, []);

  return (
    <Ctx.Provider value={{ credits, resetAt, refresh, spend, refund }}>

      {children}
      <Dialog open={outOpen} onOpenChange={setOutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Not enough credits!</DialogTitle>
            <DialogDescription>
              {needed > 1
                ? `This action needs ${needed} credits and you have ${credits ?? 0}. `
                : "Out of credits. "}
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
