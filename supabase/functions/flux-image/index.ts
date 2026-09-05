// Text-to-image with black-forest-labs/FLUX.1-schnell via the Hugging Face Inference API.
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

const MODEL = "black-forest-labs/FLUX.1-schnell";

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
    if (!hfToken) {
      return json({ error: "Image generation is not configured yet. Add your Hugging Face key in project settings." }, 200);
    }

    const body = await req.json();
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (prompt.length < 1 || prompt.length > 1500) {
      return json({ error: "Prompt must be 1–1500 characters" }, 400);
    }
    const ratio = body?.ratio === "9:16" ? "9:16" : body?.ratio === "16:9" ? "16:9" : "1:1";
    const size = ratio === "16:9"
      ? { width: 1024, height: 576 }
      : ratio === "9:16"
      ? { width: 576, height: 1024 }
      : { width: 1024, height: 1024 };

    const endpoints = [
      `https://router.huggingface.co/hf-inference/models/${MODEL}`,
      `https://router.huggingface.co/fal-ai/models/${MODEL}`,
    ];

    let res: Response | null = null;
    let lastError = "";
    let lastStatus = 0;
    for (const url of endpoints) {
      let attempt: Response;
      try {
        attempt = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${hfToken}`,
          "Content-Type": "application/json",
          Accept: "image/png",
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: { width: size.width, height: size.height, num_inference_steps: 4 },
        }),
        });
      } catch (fetchErr) {
        lastError = fetchErr instanceof Error ? fetchErr.message.slice(0, 200) : "network error";
        continue;
      }
      if (attempt.ok) { res = attempt; break; }
      lastStatus = attempt.status;
      lastError = (await attempt.text().catch(() => "")).slice(0, 300);
      if (attempt.status === 429) {
        return json({ error: "Hugging Face rate limit reached. Try again in a few minutes.", retryable: true }, 200);
      }
    }

    if (!res) {
      if (lastStatus === 401 || lastStatus === 403) {
        return json({
          error:
            "Your Hugging Face key does not have permission to run models. Create a token with the “Make calls to Inference Providers” permission enabled and save it again.",
        }, 200);
      }
      if (lastStatus === 503) {
        return json({ error: "The FLUX model is warming up. Try again in a moment.", retryable: true }, 200);
      }
      return json({ error: `Image generation failed: ${lastError || `HTTP ${lastStatus}`}` }, 200);
    }

    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength < 500) return json({ error: "The model returned an empty image." }, 200);

    const id = crypto.randomUUID();
    const path = `${user.id}/flux/${id}.png`;
    const { error: upErr } = await admin.storage.from("user-images").upload(path, bytes, {
      contentType: "image/png",
      upsert: true,
    });
    if (upErr) return json({ error: "Could not store the generated image." }, 500);

    const { data: signed } = await admin.storage
      .from("user-images")
      .createSignedUrl(path, 60 * 60 * 24 * 7);

    return json({ image_url: signed?.signedUrl ?? null, model: MODEL, ratio });
  } catch (e) {
    console.error("flux-image error:", e instanceof Error ? e.message : e);
    return json({ error: "Internal server error" }, 500);
  }
});
