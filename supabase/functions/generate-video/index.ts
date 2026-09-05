// AI video generation via the Hugging Face Inference API (free open-source models).
// Models: Wan2.1-Turbo (single clip), LTX-Video-Fast (two sequential 7.5s clips), CogVideoX-5B.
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

const MODELS: Record<ModelKey, { repo: string; fallbacks: string[]; label: string }> = {
  "wan-turbo": {
    repo: "Wan-AI/Wan2.1-T2V-1.3B-Diffusers",
    fallbacks: ["ali-vilab/text-to-video-ms-1.7b"],
    label: "Wan2.1-Turbo",
  },
  "ltx-fast": {
    repo: "Lightricks/LTX-Video",
    fallbacks: ["Lightricks/LTX-Video-0.9.7-distilled"],
    label: "LTX-Video-Fast",
  },
  "cogvideox-5b": {
    repo: "THUDM/CogVideoX-5b",
    fallbacks: ["THUDM/CogVideoX-2b"],
    label: "CogVideoX-5B",
  },
};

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
      return json({ error: "Video generation is not configured yet. Add your Hugging Face key in project settings." }, 200);
    }

    const body = await req.json();
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (prompt.length < 1 || prompt.length > 1500) {
      return json({ error: "Prompt must be 1–1500 characters" }, 400);
    }
    const modelKey: ModelKey = (["wan-turbo", "ltx-fast", "cogvideox-5b"] as ModelKey[])
      .includes(body?.model) ? body.model as ModelKey : "wan-turbo";
    const cfg = MODELS[modelKey];

    // Generate one clip; returns a signed URL or an error string.
    const genClip = async (
      seconds: number,
      clipPrompt: string,
    ): Promise<{ url?: string; repo?: string; error?: string }> => {
      let lastError = "";
      const targets = [cfg.repo, ...cfg.fallbacks].flatMap((repo) => [
        { repo, url: `https://router.huggingface.co/hf-inference/models/${repo}` },
        { repo, url: `https://router.huggingface.co/fal-ai/models/${repo}` },
      ]);
      for (const { repo, url } of targets) {
        let res: Response;
        try {
          res = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hfToken}`,
            "Content-Type": "application/json",
            Accept: "video/mp4",
          },
          body: JSON.stringify({
            inputs: clipPrompt,
            parameters: { num_frames: Math.round(Math.min(Math.max(seconds, 2), 10) * 8) },
          }),
          });
        } catch (fetchErr) {
          lastError = fetchErr instanceof Error ? fetchErr.message.slice(0, 200) : "network error";
          continue;
        }

        if (res.ok) {
          const bytes = new Uint8Array(await res.arrayBuffer());
          if (bytes.byteLength < 1000) { lastError = "The model returned an empty video."; continue; }
          const id = crypto.randomUUID();
          const path = `${user.id}/videos/${id}.mp4`;
          const { error: upErr } = await admin.storage.from("user-images").upload(path, bytes, {
            contentType: "video/mp4",
            upsert: true,
          });
          if (upErr) return { error: "Could not store the generated video." };
          const { data: signed } = await admin.storage
            .from("user-images")
            .createSignedUrl(path, 60 * 60 * 24);

          await admin.from("generated_videos").insert({
            user_id: user.id,
            prompt: clipPrompt,
            status: "succeeded",
            prediction_id: id,
            model: repo,
            video_url: signed?.signedUrl ?? null,
          });
          return { url: signed?.signedUrl ?? undefined, repo };
        }

        const errText = await res.text().catch(() => "");
        lastError = errText.slice(0, 300) || `HTTP ${res.status}`;
        if (res.status === 401 || res.status === 403) {
          return {
            error:
              "Your Hugging Face key does not have permission to run models. Create a token with the “Make calls to Inference Providers” permission enabled and save it again.",
          };
        }
        if (res.status === 429) {
          return { error: "Hugging Face rate limit reached. Try again in a few minutes." };
        }
        // 404 / 503 / 400 → model unavailable right now, try the next repo.
      }
      return { error: `Generation failed: ${lastError}` };
    };

    // LTX-Video-Fast: 15 seconds built as two sequential 7.5s clips.
    if (modelKey === "ltx-fast") {
      const first = await genClip(7.5, `${prompt}. Part 1 of 2: the opening half of the scene.`);
      if (first.error || !first.url) return json({ error: first.error ?? "Generation failed." }, 200);
      const second = await genClip(
        7.5,
        `${prompt}. Part 2 of 2: the scene continues directly from the first half, same subject, lighting and camera style.`,
      );
      const clips = [first.url, ...(second.url ? [second.url] : [])];
      return json({
        status: "succeeded",
        clips,
        video_url: clips[0],
        model: cfg.label,
        partial: !second.url,
        error: second.url ? null : "Only the first 7.5 seconds could be generated.",
      });
    }

    const clip = await genClip(Number(body?.duration) || 5, prompt);
    if (clip.error || !clip.url) return json({ error: clip.error ?? "Generation failed." }, 200);
    return json({ status: "succeeded", clips: [clip.url], video_url: clip.url, model: cfg.label });
  } catch (e) {
    console.error("generate-video error:", e instanceof Error ? e.message : e);
    return json({ error: "Internal server error" }, 500);
  }
});
