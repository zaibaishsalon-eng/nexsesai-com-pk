// Generate music with ElevenLabs Music API
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "");
    if (!jwt) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser(jwt);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { prompt, genre, duration } = await req.json();
    if (!prompt || typeof prompt !== "string" || prompt.length < 1 || prompt.length > 2000) {
      return new Response(JSON.stringify({ error: "Prompt must be 1-2000 chars" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const dur = Math.min(Math.max(Number(duration) || 30, 10), 120);
    const fullPrompt = genre ? `${genre} style. ${prompt}` : prompt;

    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY")?.trim().replace(/[^\x20-\x7E]/g, "");
    if (!ELEVENLABS_API_KEY) throw new Error("ELEVENLABS_API_KEY missing");

    const response = await fetch("https://api.elevenlabs.io/v1/music", {
      method: "POST",
      headers: {
        "xi-api-key": ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: fullPrompt, music_length_ms: dur * 1000 }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("ElevenLabs music error:", response.status, t);

      if (response.status === 402) {
        return new Response(JSON.stringify({
          error: "Music generation isn't available on the current ElevenLabs plan. Upgrade the ElevenLabs account to enable song generation.",
          code: "music_plan_upgrade_required",
          upgradeRequired: true,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const msg = response.status === 429 ? "Rate limit. Try again shortly." :
                  response.status === 401 ? "Invalid ElevenLabs API key." :
                  "Music generation failed.";
      return new Response(JSON.stringify({ error: msg }), {
        status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const buf = await response.arrayBuffer();
    const b64 = base64Encode(new Uint8Array(buf));
    return new Response(JSON.stringify({ audio: b64, mime: "audio/mpeg" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("song error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
