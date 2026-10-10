// Checks the admin access key server-side so the key never ships in the browser bundle.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
import { isAdminKey } from "../_shared/usage.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  let ok = false;
  try {
    const { key } = await req.json();
    ok = isAdminKey(key);
  } catch { /* invalid body */ }
  return new Response(JSON.stringify({ ok }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
});
