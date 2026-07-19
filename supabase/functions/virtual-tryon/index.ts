// Virtual Try-On: combine a person photo with a clothing photo via Lovable AI
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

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

    const { personUrl, clothingUrl, notes } = await req.json();
    for (const [k, v] of [["personUrl", personUrl], ["clothingUrl", clothingUrl]] as const) {
      if (!v || typeof v !== "string" || v.length > 2000) {
        return new Response(JSON.stringify({ error: `Invalid ${k}` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }
    const extra = typeof notes === "string" ? notes.slice(0, 500) : "";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    const prompt =
      "Virtual try-on. Take the person from the FIRST image and dress them in the exact clothing shown in the SECOND image. " +
      "Keep the person's face, hair, skin tone, body pose and background from the first image completely unchanged. " +
      "Fit the garment naturally to their body with realistic folds, shadows and lighting that matches the original photo. " +
      "Preserve the garment's color, pattern, texture and shape exactly as in the second image. " +
      "Photorealistic, high detail, no watermark, no text." +
      (extra ? ` Additional guidance: ${extra}` : "");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: personUrl } },
            { type: "image_url", image_url: { url: clothingUrl } },
          ],
        }],
        modalities: ["image", "text"],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      const msg = status === 429 ? "Rate limit reached. Try again shortly." :
                  status === 402 ? "AI credits exhausted." : "Try-on failed.";
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const msg = data.choices?.[0]?.message;
    const imageUrl =
      msg?.images?.[0]?.image_url?.url ||
      msg?.images?.[0]?.url ||
      (typeof msg?.content === "string" && msg.content.startsWith("data:image") ? msg.content : null);

    if (!imageUrl) {
      const textBack = typeof msg?.content === "string" ? msg.content : "";
      return new Response(JSON.stringify({
        error: textBack
          ? `The AI refused this try-on: ${textBack.slice(0, 300)}`
          : "The AI didn't return an image. Try clearer photos.",
      }), {
        status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ image_url: imageUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("virtual-tryon error:", e instanceof Error ? e.message : e);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
