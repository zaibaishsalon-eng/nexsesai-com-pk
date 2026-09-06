// Per-user Hugging Face access token: status / test / save / delete.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const mask = (t: string) => (t.length <= 8 ? "••••" : `${t.slice(0, 4)}••••${t.slice(-4)}`);

const validate = async (token: string) => {
  try {
    const res = await fetch("https://huggingface.co/api/whoami-v2", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      return { ok: false, error: res.status === 401 ? "That token was rejected by Hugging Face." : `Token check failed (${res.status})` };
    }
    const data = await res.json().catch(() => null);
    return { ok: true, name: (data?.name as string | undefined) ?? null };
  } catch {
    return { ok: false, error: "Could not reach Hugging Face. Try again." };
  }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!jwt) return json({ error: "Unauthorized" }, 401);

    const anon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authError } = await anon.auth.getUser(jwt);
    if (authError || !user) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const body = await req.json().catch(() => ({}));
    const action = typeof body?.action === "string" ? body.action : "status";

    if (action === "status") {
      const { data } = await admin.from("user_secrets").select("hf_api_token").eq("user_id", user.id).maybeSingle();
      const t = (data?.hf_api_token as string | undefined) ?? "";
      return json({ hasToken: !!t, mask: t ? mask(t) : null });
    }

    if (action === "delete") {
      const { error } = await admin.from("user_secrets")
        .update({ hf_api_token: null, updated_at: new Date().toISOString() })
        .eq("user_id", user.id);
      if (error) return json({ ok: false, error: "Could not remove the token." });
      return json({ ok: true });
    }

    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (token.length < 8 || token.length > 200) return json({ ok: false, error: "Enter a valid token." });

    const check = await validate(token);
    if (!check.ok) return json({ ok: false, error: check.error });

    if (action === "test") return json({ ok: true, name: check.name });

    if (action === "save") {
      const { error } = await admin.from("user_secrets").upsert({
        user_id: user.id,
        hf_api_token: token,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        console.error("hf-token save error:", error);
        return json({ ok: false, error: "Could not save the token." });
      }
      return json({ ok: true, mask: mask(token), name: check.name });
    }

    return json({ ok: false, error: "Unknown action" }, 400);
  } catch (e) {
    console.error("hf-token error:", e instanceof Error ? e.message : e);
    return json({ error: "Internal server error" }, 500);
  }
});
