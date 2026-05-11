// Generate AI video via Replicate (non-blocking)
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const REPLICATE_API = "https://api.replicate.com/v1";
const DEFAULT_MODEL = "bytedance/seedance-1-lite";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const token = Deno.env.get("REPLICATE_API_TOKEN")?.trim();
    if (!token) return json({ error: "REPLICATE_API_TOKEN missing" }, 500);

    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    };

    const body = await req.json().catch(() => ({}));
    const action = body.action ?? "create";

    if (action === "status") {
      const id = body.prediction_id;
      if (!id) return json({ error: "prediction_id required" }, 400);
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

    // create
    const prompt = (body.prompt ?? "").trim();
    if (!prompt || prompt.length > 1000) return json({ error: "Invalid prompt" }, 400);

    const aspect_ratio = body.aspect_ratio ?? "16:9";
    const duration = Number(body.duration ?? 5);
    const model = body.model ?? DEFAULT_MODEL;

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
