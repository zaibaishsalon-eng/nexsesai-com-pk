import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

const REFRESH_BUFFER_MS = 60_000;

const needsRefresh = (session: Session) => {
  if (!session.expires_at) return false;
  return session.expires_at * 1000 <= Date.now() + REFRESH_BUFFER_MS;
};

let refreshPromise: Promise<Session | null> | null = null;

export const getFreshSession = async (): Promise<Session | null> => {
  const { data, error } = await supabase.auth.getSession();
  const session = data.session;

  if (error || !session) return null;
  if (!needsRefresh(session)) return session;

  if (!refreshPromise) {
    refreshPromise = supabase.auth.refreshSession()
      .then(async ({ data: refreshed, error: refreshError }) => {
        if (refreshError || !refreshed.session) {
          await supabase.auth.signOut();
          return null;
        }

        return refreshed.session;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
};