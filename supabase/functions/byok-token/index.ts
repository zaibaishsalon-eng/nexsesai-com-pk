// Bring-Your-Own-Key: stores a user's personal OpenAI-compatible API key after server-side
// validation. A stored key unlocks all models and bypasses usage limits in enforceUsage.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const mask = (k: string) => (k.length <= 8 ? "••••" : `${k.slice(0, 4)}••••${k.slice(-4)}`);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "Unauthorized" }, 401);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data: { user }, error: authError } = await sb.auth.getUser(jwt);
  if (authError || !user) return json({ error: "Unauthorized" }, 401);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  let body: { action?: string; apiKey?: unknown } = {};
  try { body = await req.json(); } catch { /* empty body = status */ }
  const action = body?.action ?? "status";

  if (action === "status") {
    const { data } = await admin.from("user_secrets").select("byok_api_key").eq("user_id", user.id).maybeSingle();
    const key = data?.byok_api_key as string | null | undefined;
    return json({ hasKey: !!key, mask: key ? mask(key) : null });
  }

  if (action === "save") {
    const raw = body?.apiKey;
    if (typeof raw !== "string" || raw.trim().length < 20 || raw.trim().length > 250) {
      return json({ ok: false, error: "That doesn't look like a valid API key." });
    }
    const trimmed = raw.trim();
    // Validate the key with the provider before storing it.
    try {
      const r = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${trimmed}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!r.ok) {
        return json({ ok: false, error: "The key was rejected by the provider. Check it and try again." });
      }
    } catch {
      return json({ ok: false, error: "Could not reach the provider to verify the key. Try again." });
    }
    const { error } = await admin.from("user_secrets")
      .upsert({ user_id: user.id, byok_api_key: trimmed }, { onConflict: "user_id" });
    if (error) return json({ ok: false, error: "Could not save the key." }, 500);
    return json({ ok: true, mask: mask(trimmed) });
  }

  if (action === "remove") {
    const { error } = await admin.from("user_secrets").update({ byok_api_key: null }).eq("user_id", user.id);
    if (error) return json({ ok: false, error: "Could not remove the key." }, 500);
    return json({ ok: true });
  }

  return json({ ok: false, error: "Unknown action" }, 400);
});
