// AI video generation through the Hugging Face Inference Providers router (fal-ai queue).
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

type ModelKey = "wan-turbo" | "ltx-fast" | "cogvideox-5b";

const MODELS: Record<ModelKey, { path: string; label: string }> = {
  "wan-turbo": { path: "fal-ai/wan/v2.2-a14b/text-to-video", label: "Wan 2.2 Turbo" },
  "ltx-fast": { path: "fal-ai/ltx-video-13b-distilled", label: "LTX-Video-Fast" },
  "cogvideox-5b": { path: "fal-ai/hunyuan-video", label: "HunyuanVideo" },
};

const ROUTER = "https://router.huggingface.co/fal-ai";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
      return json({ error: "Add your own Hugging Face access token to generate videos.", needsToken: true }, 200);
    }


    const body = await req.json();
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (prompt.length < 1 || prompt.length > 1500) {
      return json({ error: "Prompt must be 1–1500 characters" }, 400);
    }
    const modelKey: ModelKey = (["wan-turbo", "ltx-fast", "cogvideox-5b"] as ModelKey[])
      .includes(body?.model) ? body.model as ModelKey : "wan-turbo";
    const cfg = MODELS[modelKey];
    const auth = { Authorization: `Bearer ${hfToken}` };

    const genClip = async (clipPrompt: string): Promise<{ url?: string; error?: string }> => {
      let submit: Response;
      try {
        submit = await fetch(`${ROUTER}/${cfg.path}?_subdomain=queue`, {
          method: "POST",
          headers: { ...auth, "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: clipPrompt }),
        });
      } catch (e) {
        return { error: e instanceof Error ? e.message.slice(0, 200) : "network error" };
      }

      if (!submit.ok) {
        const t = (await submit.text().catch(() => "")).slice(0, 300);
        if (submit.status === 401 || submit.status === 403) {
          return {
            error:
              "Your Hugging Face key does not have permission to run models. Create a token with the “Make calls to Inference Providers” permission enabled and save it again.",
          };
        }
        if (submit.status === 402) {
          return { error: "Your Hugging Face account is out of inference credits for video generation." };
        }
        if (submit.status === 429) {
          return { error: "Hugging Face rate limit reached. Try again in a few minutes." };
        }
        return { error: `Generation failed: ${t || `HTTP ${submit.status}`}` };
      }

      const queued = await submit.json().catch(() => null);
      const requestId: string | undefined = queued?.request_id;
      if (!requestId) return { error: "The video provider did not accept the request." };

      const base = `${ROUTER}/${cfg.path}/requests/${requestId}`;
      let completed = false;
      for (let i = 0; i < 100; i++) {
        await sleep(4000);
        const st = await fetch(`${base}/status?_subdomain=queue`, { headers: auth }).catch(() => null);
        if (!st || !st.ok) continue;
        const sj = await st.json().catch(() => null);
        if (sj?.status === "COMPLETED") { completed = true; break; }
        if (sj?.status === "FAILED" || sj?.status === "ERROR") {
          return { error: "The model failed to generate this video. Try a different prompt or model." };
        }
      }
      if (!completed) return { error: "The video is taking too long. Try again or pick a faster model." };

      const resultRes = await fetch(`${base}?_subdomain=queue`, { headers: auth }).catch(() => null);
      if (!resultRes || !resultRes.ok) return { error: "Could not read the finished video." };
      const result = await resultRes.json().catch(() => null);
      const videoUrl: string | undefined = result?.video?.url ?? result?.videos?.[0]?.url;
      if (!videoUrl) return { error: "The model returned an empty video." };

      const dl = await fetch(videoUrl).catch(() => null);
      if (!dl || !dl.ok) return { error: "Could not download the generated video." };
      const bytes = new Uint8Array(await dl.arrayBuffer());
      if (bytes.byteLength < 1000) return { error: "The model returned an empty video." };

      const id = crypto.randomUUID();
      const path = `${user.id}/videos/${id}.mp4`;
      const { error: upErr } = await admin.storage.from("user-images").upload(path, bytes, {
        contentType: "video/mp4",
        upsert: true,
      });
      if (upErr) return { error: "Could not store the generated video." };
      const { data: signed } = await admin.storage
        .from("user-images")
        .createSignedUrl(path, 60 * 60 * 24 * 7);

      await admin.from("generated_videos").insert({
        user_id: user.id,
        prompt: clipPrompt,
        status: "succeeded",
        prediction_id: id,
        model: cfg.path,
        video_url: signed?.signedUrl ?? null,
      });

      return { url: signed?.signedUrl ?? undefined };
    };

    // LTX-Video-Fast: a longer video built from two sequential parts.
    if (modelKey === "ltx-fast") {
      const first = await genClip(`${prompt}. Part 1 of 2: the opening half of the scene.`);
      if (first.error || !first.url) return json({ error: first.error ?? "Generation failed." }, 200);
      const second = await genClip(
        `${prompt}. Part 2 of 2: the scene continues directly from the first half, same subject, lighting and camera style.`,
      );
      const clips = [first.url, ...(second.url ? [second.url] : [])];
      return json({
        status: "succeeded",
        clips,
        video_url: clips[0],
        model: cfg.label,
        partial: !second.url,
        error: second.url ? null : "Only the first part could be generated.",
      });
    }

    const clip = await genClip(prompt);
    if (clip.error || !clip.url) return json({ error: clip.error ?? "Generation failed." }, 200);
    return json({ status: "succeeded", clips: [clip.url], video_url: clip.url, model: cfg.label });
  } catch (e) {
    console.error("generate-video error:", e instanceof Error ? e.message : e);
    return json({ error: "Internal server error" }, 500);
  }
});
