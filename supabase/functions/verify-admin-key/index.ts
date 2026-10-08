// Checks the admin access key server-side so the key never ships in the browser bundle.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const ADMIN_KEY = Deno.env.get("ADMIN_ACCESS_KEY") ?? "watch dogs";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  let ok = false;
  try {
    const { key } = await req.json();
    ok = typeof key === "string" && key.length <= 100 && key.trim() === ADMIN_KEY;
  } catch { /* invalid body */ }
  return new Response(JSON.stringify({ ok }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
});
