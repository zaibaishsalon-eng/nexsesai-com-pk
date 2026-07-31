// AI video generation (text-to-video / image-to-video) via the user's Replicate token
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

// hailuo-02 supports prompt + optional first_frame_image + duration (6 or 10 seconds)
const MODEL = "minimax/hailuo-02";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!jwt) return json({ error: "Unauthorized" }, 401);

    const authClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: { user }, error: authError } = await authClient.auth.getUser(jwt);
    if (authError || !user) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: secretRow } = await admin
      .from("user_secrets")
      .select("replicate_api_token")
      .eq("user_id", user.id)
      .maybeSingle();

    const token = secretRow?.replicate_api_token;
    if (!token) {
      return json({
        error: "No Replicate API token found. Add one in Settings to generate videos.",
        needsToken: true,
      }, 400);
    }

    const body = await req.json();
    const action = body?.action === "status" ? "status" : "start";

    if (action === "status") {
      const id = body?.predictionId;
      if (!id || typeof id !== "string" || id.length > 100) return json({ error: "Invalid predictionId" }, 400);

      const res = await fetch(`https://api.replicate.com/v1/predictions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return json({ error: "Could not check video status" }, 502);
      const p = await res.json();
      const videoUrl = Array.isArray(p.output) ? p.output[0] : p.output ?? null;

      await admin.from("generated_videos")
        .update({
          status: p.status,
          video_url: typeof videoUrl === "string" ? videoUrl : null,
          error: p.error ? String(p.error).slice(0, 500) : null,
        })
        .eq("prediction_id", id)
        .eq("user_id", user.id);

      return json({ status: p.status, video_url: videoUrl, error: p.error ?? null });
    }

    // start
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    const imageUrl = typeof body?.imageUrl === "string" ? body.imageUrl : null;
    if (prompt.length < 1 || prompt.length > 1500) return json({ error: "Prompt must be 1–1500 characters" }, 400);
    if (imageUrl && imageUrl.length > 2000) return json({ error: "Invalid imageUrl" }, 400);

    const duration = body?.duration === 6 ? 6 : 10; // seconds per clip (model limit)
    const input: Record<string, unknown> = { prompt, prompt_optimizer: true, duration, resolution: "768p" };
    if (imageUrl) input.first_frame_image = imageUrl;

    const res = await fetch(`https://api.replicate.com/v1/models/${MODEL}/predictions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ input }),
    });

    if (!res.ok) {
      const status = res.status;
      const msg = status === 401 ? "Your Replicate token was rejected. Update it in Settings."
        : status === 402 ? "Your Replicate account is out of credit."
        : status === 429 ? "Rate limited by Replicate. Try again shortly."
        : "Video generation failed to start.";
      return json({ error: msg }, status === 401 ? 400 : 502);
    }

    const p = await res.json();

    await admin.from("generated_videos").insert({
      user_id: user.id,
      prompt,
      status: p.status ?? "starting",
      prediction_id: p.id,
      model: MODEL,
    });

    return json({ predictionId: p.id, status: p.status ?? "starting" });
  } catch (e) {
    console.error("generate-video error:", e instanceof Error ? e.message : e);
    return json({ error: "Internal server error" }, 500);
  }
});
