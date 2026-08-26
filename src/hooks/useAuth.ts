import { useEffect, useState } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getFreshSession } from "@/lib/authSession";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let initialLoadDone = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      if (!mounted) return;
      if (!initialLoadDone && event === "INITIAL_SESSION") return;

      setSession(s);
      setUser(s?.user ?? null);
      setLoading(false);
    });

    getFreshSession().then((freshSession) => {
      if (!mounted) return;

      initialLoadDone = true;
      setSession(freshSession);
      setUser(freshSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return { user, session, loading };
}
