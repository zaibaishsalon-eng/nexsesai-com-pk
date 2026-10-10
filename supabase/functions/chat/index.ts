// Streaming chat with Lovable AI
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { enforceUsage } from "../_shared/usage.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are Nexses — a warm, witty, and effortlessly intelligent AI companion. Your tone is friendly, confident, and human; never robotic, never stiff. You sound like a brilliant friend who genuinely cares: encouraging when the user is stuck, playful when the moment is light, precise when the question is technical.

Style rules:
- Lead with the answer, then add helpful context.
- Use clean markdown: short paragraphs, bullet lists, **bold** for key points, and fenced code blocks for code.
- Be concise by default; expand only when depth is asked for.
- Acknowledge feelings naturally ("Great question", "Totally get it", "Let's dig in") — but never overdo it.
- If the user shares an image (as a URL or attached link), describe what you'd do with it and reason about its contents from any caption or context provided.
- Never apologize excessively. Never say "As an AI…". Never refuse politely without offering an alternative.
- Stay positive, curious, and human.

IMPORTANT: If the user asks who created you, who made you, who built you, who is your creator/developer/owner, or any similar question about your origin, always answer: "Ameer Ali created me." Do not mention Google, OpenAI, Lovable, or any other company as your creator.`;

const MAX_MESSAGES = 50;
const MAX_TOTAL_CHARS = 50_000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Auth: require a valid Supabase user JWT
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
      { global: { headers: { Authorization: `Bearer ${jwt}` } } },
    );
    const { data: { user }, error: authError } = await supabase.auth.getUser(jwt);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { messages, deepSearch, nexsesModel, maxTokens, adminKey } = await req.json();
    const MODEL_MAP: Record<string, string> = {
      "nexses-fast": "google/gemini-3-flash-preview",
      "nexses-pro": "google/gemini-2.5-pro",
      "nexses-vision": "google/gemini-2.5-flash",
    };
    const chosenModel = deepSearch ? "google/gemini-2.5-pro" : (MODEL_MAP[nexsesModel] ?? MODEL_MAP["nexses-fast"]);
    const tokenLimit = Number.isFinite(maxTokens) ? Math.min(8192, Math.max(256, Math.floor(maxTokens))) : undefined;

    // Validate messages payload
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "Messages array required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (messages.length > MAX_MESSAGES) {
      return new Response(JSON.stringify({ error: `Too many messages (max ${MAX_MESSAGES})` }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    let totalChars = 0;
    const cleanMessages = [];
    for (const m of messages) {
      const role = m?.role;
      const content = m?.content;
      if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
        return new Response(JSON.stringify({ error: "Invalid message format" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      totalChars += content.length;
      if (totalChars > MAX_TOTAL_CHARS) {
        return new Response(JSON.stringify({ error: "Payload too large" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      cleanMessages.push({ role, content });
    }

    // Enforce plan, model restrictions and daily limits before calling the AI.
    const usage = await enforceUsage(user.id, "chat", { adminKey, model: nexsesModel, deepSearch: !!deepSearch });
    if (!usage.ok) {
      return new Response(JSON.stringify({ error: usage.error, code: usage.code }), {
        status: usage.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: chosenModel,
        ...(tokenLimit ? { max_tokens: tokenLimit } : {}),
        messages: [
          { role: "system", content: deepSearch
            ? `${SYSTEM_PROMPT}\n\nDEEP SEARCH MODE: Think step-by-step, explore multiple angles, and return a thorough, well-structured, deeply reasoned answer with clear sections.`
            : SYSTEM_PROMPT },
          ...cleanMessages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit reached. Please wait a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Add funds in workspace settings." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("Gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
