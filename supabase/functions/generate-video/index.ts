// Generate AI video via Replicate (non-blocking)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const REPLICATE_API = "https://api.replicate.com/v1";
const DEFAULT_MODEL = "bytedance/seedance-1-lite";
const ALLOWED_MODELS = new Set<string>([
  "bytedance/seedance-1-lite",
]);
const VALID_RATIOS = new Set<string>(["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"]);
const VALID_DURATIONS = new Set<number>([5, 10]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Auth required
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "");
    if (!jwt) return json({ error: "Unauthorized" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser(jwt);
    if (authError || !user) return json({ error: "Unauthorized" }, 401);

    const { data: profile } = await supabase
      .from("profiles")
      .select("replicate_api_token")
      .eq("id", user.id)
      .maybeSingle();
    const token = profile?.replicate_api_token?.trim();
    if (!token) return json({ error: "Add your Replicate API token in Settings to generate videos." }, 200);

    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    };

    const body = await req.json().catch(() => ({}));
    const action = body.action ?? "create";

    if (action === "status") {
      const id = body.prediction_id;
      if (!id || typeof id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(id)) {
        return json({ error: "Invalid prediction_id" }, 400);
      }
      const r = await fetch(`${REPLICATE_API}/predictions/${id}`, { headers });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        const message = r.status === 401
          ? "Invalid Replicate API token. Update the REPLICATE_API_TOKEN secret."
          : data.detail || "Failed to fetch video status";
        return json({ error: message }, 200);
      }
      const output = Array.isArray(data.output) ? data.output[0] : data.output;
      return json({
        status: data.status,
        video_url: typeof output === "string" ? output : null,
        error: data.error ?? null,
      });
    }

    // create — validate all inputs against allowlists
    const prompt = (body.prompt ?? "").toString().trim();
    if (!prompt || prompt.length > 1000) return json({ error: "Invalid prompt" }, 400);

    const aspect_ratio = VALID_RATIOS.has(body.aspect_ratio) ? body.aspect_ratio : "16:9";
    const durationNum = Number(body.duration ?? 5);
    const duration = VALID_DURATIONS.has(durationNum) ? durationNum : 5;
    const requestedModel = typeof body.model === "string" ? body.model : DEFAULT_MODEL;
    const model = ALLOWED_MODELS.has(requestedModel) ? requestedModel : DEFAULT_MODEL;

    const r = await fetch(`${REPLICATE_API}/models/${model}/predictions`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json", Prefer: "respond-async" },
      body: JSON.stringify({
        input: { prompt, aspect_ratio, duration, resolution: "480p" },
      }),
    });

    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("Replicate error:", data);
      const message = r.status === 401
        ? "Invalid Replicate API token. Update the REPLICATE_API_TOKEN secret with a fresh token from replicate.com/account/api-tokens."
        : data.detail || "Video generation failed";
      return json({ error: message }, 200);
    }

    return json({ prediction_id: data.id, status: data.status ?? "starting" });
  } catch (e) {
    console.error("generate-video error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown" }, 200);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
