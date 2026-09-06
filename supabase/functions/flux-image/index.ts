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

    const { data: secretRow } = await admin
      .from("user_secrets")
      .select("hf_api_token")
      .eq("user_id", user.id)
      .maybeSingle();
    const hfToken = (secretRow?.hf_api_token as string | undefined) ?? "";
    if (!hfToken) {
      return json({ error: "Add your own Hugging Face access token to generate images.", needsToken: true }, 200);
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

    // FLUX.1-schnell via the fal-ai provider on the Hugging Face router.
    let lastFetchError = "";
    const res = await fetch(`https://router.huggingface.co/fal-ai/fal-ai/flux/schnell`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hfToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt,
        image_size: { width: size.width, height: size.height },
        num_inference_steps: 4,
        enable_safety_checker: true,
      }),
    }).catch((e) => {
      lastFetchError = e instanceof Error ? e.message.slice(0, 200) : "network error";
      return null;
    });

    if (!res) {
      return json({ error: `Image generation failed: ${lastFetchError}` }, 200);
    }
    if (!res.ok) {
      const errText = (await res.text().catch(() => "")).slice(0, 300);
      if (res.status === 401 || res.status === 403) {
        return json({
          error:
            "Your Hugging Face key does not have permission to run models. Create a token with the “Make calls to Inference Providers” permission enabled and save it again.",
        }, 200);
      }
      if (res.status === 429) {
        return json({ error: "Hugging Face rate limit reached. Try again in a few minutes.", retryable: true }, 200);
      }
      if (res.status === 503) {
        return json({ error: "The FLUX model is warming up. Try again in a moment.", retryable: true }, 200);
      }
      return json({ error: `Image generation failed: ${errText || `HTTP ${res.status}`}` }, 200);
    }

    const payload = await res.json().catch(() => null);
    const imageUrl: string | undefined = payload?.images?.[0]?.url;
    if (!imageUrl) return json({ error: "The model returned an empty image." }, 200);
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) return json({ error: "Could not download the generated image." }, 200);
    const bytes = new Uint8Array(await imgRes.arrayBuffer());
    if (bytes.byteLength < 500) return json({ error: "The model returned an empty image." }, 200);

    const id = crypto.randomUUID();
    const path = `${user.id}/flux/${id}.jpg`;
    const { error: upErr } = await admin.storage.from("user-images").upload(path, bytes, {
      contentType: "image/jpeg",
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
