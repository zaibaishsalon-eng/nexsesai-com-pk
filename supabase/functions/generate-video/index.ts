// AI video generation.
// Primary provider: Hugging Face Inference API (free tier, open-source text-to-video models).
// Fallback: Lovable AI Gateway (google/veo-3.1-lite) when no Hugging Face token is configured.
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

const GATEWAY = "https://ai.gateway.lovable.dev/v1";

// Open-source text-to-video models on Hugging Face, tried in order.
const HF_MODELS = [
  "Wan-AI/Wan2.1-T2V-1.3B-Diffusers",
  "Lightricks/LTX-Video",
  "ali-vilab/text-to-video-ms-1.7b",
];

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

    const hfToken = Deno.env.get("HUGGING_FACE_ACCESS_TOKEN");
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    if (!hfToken && !lovableKey) {
      return json({ error: "Video generation is not configured." }, 400);
    }

    const body = await req.json();
    const action = body?.action === "status" ? "status" : "start";

    // ---- status (only the Lovable gateway path is async) ----
    if (action === "status") {
      const id = body?.predictionId;
      if (!id || typeof id !== "string" || id.length > 100) return json({ error: "Invalid predictionId" }, 400);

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

    // ---- start ----
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    const imageUrl = typeof body?.imageUrl === "string" ? body.imageUrl : null;
    if (prompt.length < 1 || prompt.length > 1500) return json({ error: "Prompt must be 1–1500 characters" }, 400);
    if (imageUrl && imageUrl.length > 2000) return json({ error: "Invalid imageUrl" }, 400);

    const reqDur = Number(body?.duration);
    const gwSeconds = reqDur === 4 ? "4" : reqDur === 6 ? "6" : "8";

    // Hugging Face Inference API — synchronous: returns the MP4 bytes directly.
    if (hfToken) {
      let lastError = "";
      for (const model of HF_MODELS) {
        const res = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hfToken}`,
            "Content-Type": "application/json",
            Accept: "video/mp4",
          },
          body: JSON.stringify({
            inputs: prompt,
            parameters: { num_frames: Math.min(Math.max(reqDur || 4, 2), 6) * 8 },
          }),
        });

        if (res.ok) {
          const bytes = new Uint8Array(await res.arrayBuffer());
          if (bytes.byteLength < 1000) { lastError = "The model returned an empty video."; continue; }
          const id = crypto.randomUUID();
          const path = `${user.id}/videos/${id}.mp4`;
          const { error: upErr } = await admin.storage.from("user-images").upload(path, bytes, {
            contentType: "video/mp4",
            upsert: true,
          });
          if (upErr) return json({ error: "Could not store the generated video." }, 500);
          const { data: signed } = await admin.storage.from("user-images").createSignedUrl(path, 60 * 60 * 24);

          await admin.from("generated_videos").insert({
            user_id: user.id,
            prompt,
            status: "succeeded",
            prediction_id: id,
            model,
            video_url: signed?.signedUrl ?? null,
          });

          return json({ status: "succeeded", video_url: signed?.signedUrl ?? null, model });
        }

        const errText = await res.text().catch(() => "");
        lastError = errText.slice(0, 300) || `HTTP ${res.status}`;
        // 404 / 503 = model not served on the free Inference API right now — try the next one.
        if (res.status === 404 || res.status === 503 || res.status === 400) continue;
        if (res.status === 401 || res.status === 403) {
          return json({ error: "Your Hugging Face token was rejected. Update it in project settings." }, 200);
        }
        if (res.status === 429) {
          return json({ error: "Hugging Face free-tier rate limit reached. Try again in a few minutes.", retryable: true }, 200);
        }
      }

      // No Hugging Face model could serve the request — fall back to the gateway if possible.
      if (!lovableKey) {
        return json({ error: `Hugging Face video generation failed: ${lastError}` }, 200);
      }
    }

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
  } catch (e) {
    console.error("generate-video error:", e instanceof Error ? e.message : e);
    return json({ error: "Internal server error" }, 500);
  }
});
