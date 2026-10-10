// Consumes one daily image generation before the browser generates an image.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { enforceUsage } from "../_shared/usage.ts";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "Unauthorized" }, 401);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data: { user } } = await sb.auth.getUser(jwt);
  if (!user) return json({ error: "Unauthorized" }, 401);
  let adminKey: unknown;
  try { adminKey = (await req.json())?.adminKey; } catch { /* no body */ }
  const r = await enforceUsage(user.id, "image", { adminKey });
  if (!r.ok) return json({ ok: false, error: r.error, code: r.code });
  return json({ ok: true });
});
