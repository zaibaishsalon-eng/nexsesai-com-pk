// Edit/transform an existing image with Lovable AI (Nano Banana)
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

    const { sourceUrl, prompt, style } = await req.json();
    if (!sourceUrl || typeof sourceUrl !== "string" || sourceUrl.length > 2000) {
      return new Response(JSON.stringify({ error: "Invalid sourceUrl" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!prompt || typeof prompt !== "string" || prompt.length > 1000) {
      return new Response(JSON.stringify({ error: "Invalid prompt" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (style !== undefined && (typeof style !== "string" || style.length > 50)) {
      return new Response(JSON.stringify({ error: "Invalid style" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    const fullPrompt = style && style !== "default"
      ? `${prompt}. Apply style: ${style}. Keep the subject recognizable, highly detailed, professional quality.`
      : `${prompt}. Keep the subject recognizable, highly detailed, professional quality.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{
          role: "user",
          content: [
            { type: "text", text: fullPrompt },
            { type: "image_url", image_url: { url: sourceUrl } },
          ],
        }],
        modalities: ["image", "text"],
      }),
    });

    if (!response.ok) {
      const status = response.status;
      let upstream = "";
      try {
        const body = await response.json();
        upstream = typeof body?.error === "string" ? body.error : body?.error?.message ?? body?.message ?? "";
      } catch { /* ignore */ }
      console.error("AI gateway error", status, upstream);
      const msg = status === 429 ? "Rate limit reached. Try again in a moment." :
                  status === 402 ? "Image editing is temporarily unavailable because the shared AI balance cannot cover this request. Your Nexses credit will be refunded. Please try again after the daily AI balance resets or ask the app owner to add AI credits." :
                  status === 403 ? (upstream || "AI image editing is currently blocked for this workspace.") :
                  "Image transform failed. Try another photo.";
      const clientStatus = status === 402 || status === 403 ? 200 : status;
      return new Response(JSON.stringify({
        error: msg,
        errorCode: status,
        retryable: status === 429 || status >= 500,
        requires: status === 402 ? "top_up" : status === 403 ? "admin_action" : undefined,
      }), {
        status: clientStatus, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const msg = data.choices?.[0]?.message;
    const imageUrl =
      msg?.images?.[0]?.image_url?.url ||
      msg?.images?.[0]?.url ||
      (typeof msg?.content === "string" && msg.content.startsWith("data:image") ? msg.content : null);

    if (!imageUrl) {
      console.error("No image in AI response:", JSON.stringify(data).slice(0, 2000));
      const textBack = typeof msg?.content === "string" ? msg.content : "";
      return new Response(JSON.stringify({
        error: textBack
          ? `The AI refused this edit: ${textBack.slice(0, 300)}`
          : "The AI didn't return an image. Try a different photo or a simpler prompt.",
      }), {
        status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ image_url: imageUrl }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("edit-image error:", e instanceof Error ? e.message : e);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
