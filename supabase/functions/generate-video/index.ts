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
const GATEWAY = "https://ai.gateway.lovable.dev/v1";

// Fetch an image and convert it to a base64 data URL for image-to-video
async function toDataUrl(url: string): Promise<string | undefined> {
  try {
    const res = await fetch(url);
    if (!res.ok) return undefined;
    const type = res.headers.get("content-type") ?? "image/jpeg";
    const buf = new Uint8Array(await res.arrayBuffer());
    let binary = "";
    for (let i = 0; i < buf.length; i++) binary += String.fromCharCode(buf[i]);
    return `data:${type};base64,${btoa(binary)}`;
  } catch {
    return undefined;
  }
}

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

    // Prefer the user's own token, then the project-level Replicate token,
    // and only fall back to the shared Lovable AI gateway balance.
    const token = secretRow?.replicate_api_token || Deno.env.get("REPLICATE_API_TOKEN");
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    const useGateway = !token;
    if (!token && !lovableKey) {
      return json({
        error: "Video generation is not configured. Add a Replicate API token in Settings.",
        needsToken: true,
      }, 400);
    }

    const body = await req.json();
    const action = body?.action === "status" ? "status" : "start";

    if (action === "status") {
      const id = body?.predictionId;
      if (!id || typeof id !== "string" || id.length > 100) return json({ error: "Invalid predictionId" }, 400);

      if (id.startsWith("video_")) {
        const jobRes = await fetch(`${GATEWAY}/videos/${id}`, {
          headers: { Authorization: `Bearer ${lovableKey}` },
        });
        if (!jobRes.ok) return json({ error: "Could not check video status" }, 502);
        const job = await jobRes.json();
        const status = job.status === "completed" ? "succeeded" : job.status === "failed" ? "failed" : "processing";
        let videoUrl: string | null = null;

        if (job.status === "completed") {
          const path = `${user.id}/videos/${id}.mp4`;
          const mp4Res = await fetch(`${GATEWAY}/videos/${id}/content`, {
            headers: { Authorization: `Bearer ${lovableKey}` },
          });
          if (mp4Res.ok) {
            const bytes = new Uint8Array(await mp4Res.arrayBuffer());
            await admin.storage.from("user-images").upload(path, bytes, {
              contentType: "video/mp4",
              upsert: true,
            });
          }
          const { data: signed } = await admin.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24);
          videoUrl = signed?.signedUrl ?? null;
        }

        await admin.from("generated_videos")
          .update({
            status,
            video_url: videoUrl,
            error: job.error?.message ? String(job.error.message).slice(0, 500) : null,
          })
          .eq("prediction_id", id)
          .eq("user_id", user.id);

        return json({ status, video_url: videoUrl, error: job.error?.message ?? null });
      }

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

    const reqDur = Number(body?.duration);
    const duration = reqDur === 6 || reqDur === 4 ? 6 : 10; // Replicate model supports 6 or 10
    const gwSeconds = reqDur === 4 ? "4" : reqDur === 6 ? "6" : "8"; // gateway allows 4/6/8

    if (useGateway) {
      const createRes = await fetch(`${GATEWAY}/videos`, {
        method: "POST",
        headers: { Authorization: `Bearer ${lovableKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/veo-3.1-lite",
          prompt,
          seconds: gwSeconds,
          size: "1280x720",

          ...(imageUrl ? { input_reference: await toDataUrl(imageUrl) } : {}),
        }),
      });
      if (!createRes.ok) {
        const err = await createRes.json().catch(() => null);
        // Provider limits are expected product states, not edge-function crashes. Return
        // a handled result so the client can show guidance without the runtime overlay.
        const expectedProviderError = createRes.status === 429 || createRes.status === 402 || createRes.status === 400;
        return json({
          error: err?.message ?? "Video generation failed to start.",
          errorCode: createRes.status,
          outOfWorkspaceCredits: createRes.status === 402,
          retryable: createRes.status === 429,
        }, expectedProviderError ? 200 : 502);
      }
      const job = await createRes.json();
      await admin.from("generated_videos").insert({
        user_id: user.id,
        prompt,
        status: "processing",
        prediction_id: job.id,
        model: "google/veo-3.1-lite",
      });
      return json({ predictionId: job.id, status: "processing" });
    }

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
